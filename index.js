import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const name = 'global-prompt';
export const inject = ['systemPrompt', 'connection'];

const PRESET_ZH = '请用中文进行思考回答我';

/** 提示词总长度上限，防止拼进请求后超上下文导致报错 */
const MAX_TOTAL_CHARS = 4000;
/** 单段上限 */
const MAX_PART_CHARS = 2000;

/** 首轮注入记录：按作用域对象直接计数（绝不可 JSON.stringify 作用域，会触发 ctx 代理报错） */
const scopeCount = new WeakMap();
const stringCount = new Map();
let fallbackCount = 0;
/** 首轮注入记录上限，防止无限增长 */
const MAX_TRACKED = 500;

function rememberScope(scope) {
  if (!scope) return ++fallbackCount;
  const t = typeof scope;
  if (t === 'object' || t === 'function') {
    const n = (scopeCount.get(scope) || 0) + 1;
    scopeCount.set(scope, n);
    return n;
  }
  const key = String(scope);
  const n = (stringCount.get(key) || 0) + 1;
  stringCount.set(key, n);
  if (stringCount.size > MAX_TRACKED) {
    const first = stringCount.keys().next().value;
    if (first !== undefined) stringCount.delete(first);
  }
  return n;
}

const CLIP_SUFFIX = '\n…（已截断）';

/** 插件自身版本，供设置面板的「检查更新」比对。 */
const VERSION = (() => {
  try {
    return JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version || '';
  } catch { return ''; }
})();

function clip(text, limit) {
  if (typeof text !== 'string') return '';
  if (text.length <= limit) return text;
  return text.slice(0, Math.max(0, limit - CLIP_SUFFIX.length)) + CLIP_SUFFIX;
}
const MAX_PRESETS = 12;
const EMPTY = {
  presetZh: false, personaEnabled: false, persona: '', promptEnabled: false, prompt: '', presets: [],
  workspaceEnabled: true, workspacePrompts: {}, sessionEnabled: true, sessionPrompts: {},
};
const MAX_KEYS = 40;
/** 最近一次注入时的作用域，设置面板用它确定「当前工作区 / 当前会话」。 */
const lastScope = { cwd: '', sessionId: '' };

function normalizeMap(raw, maxLen) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 300) continue;
    if (typeof v !== 'string' || !v.trim()) continue;
    out[k] = v.slice(0, maxLen);
    if (Object.keys(out).length >= MAX_KEYS) break;
  }
  return out;
}

/** 模板：{ id, name, text }，数量与单条长度都限死，避免状态文件被撑爆。 */
function normalizePresets(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, MAX_PRESETS)) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' && item.id ? item.id.slice(0, 40) : '';
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, 40) : '';
    const text = typeof item.text === 'string' ? item.text.slice(0, MAX_PART_CHARS) : '';
    if (!id || !text) continue;
    out.push({ id, name: name || '未命名模板', text });
  }
  return out;
}

function stateFile() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  return path.join(home, 'global-prompt.json');
}

function readState() {
  try {
    const v = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    return {
      presetZh: v.presetZh === true,
      personaEnabled: v.personaEnabled === true,
      persona: typeof v.persona === 'string' ? v.persona : '',
      promptEnabled: v.promptEnabled === true,
      prompt: typeof v.prompt === 'string' ? v.prompt : '',
      presets: normalizePresets(v.presets),
      workspaceEnabled: v.workspaceEnabled !== false,
      workspacePrompts: normalizeMap(v.workspacePrompts, MAX_PART_CHARS),
      sessionEnabled: v.sessionEnabled !== false,
      sessionPrompts: normalizeMap(v.sessionPrompts, MAX_PART_CHARS),
    };
  } catch {
    return { ...EMPTY };
  }
}

function writeState(patch) {
  const next = { ...readState(), ...patch };
  const file = stateFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(next, null, 2), { mode: 0o600 });
  return next;
}

const VARIABLE_ALIASES = {
  日期: 'date', 时间: 'time', 星期: 'weekday', 目录: 'cwd', 模型: 'model',
};

function formatDate(now) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function substituteVariables(text, context) {
  if (!text || text.indexOf('{{') === -1) return text;
  const now = new Date();
  const scope = (context && context.scope) || {};
  const values = {
    date: formatDate(now),
    time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    weekday: new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(now),
    cwd: typeof scope.cwd === 'string' ? scope.cwd : (() => { try { return process.cwd(); } catch { return ''; } })(),
    model: typeof scope.model === 'string' ? scope.model : '',
  };
  return text.replace(/\{\{\s*([^{}]{1,24}?)\s*\}\}/g, (whole, raw) => {
    const key = VARIABLE_ALIASES[raw] || raw;
    return Object.prototype.hasOwnProperty.call(values, key) && values[key] !== ''
      ? String(values[key])
      : whole;
  });
}

export function composePrompt(s, context) {
  const parts = [];
  if (s.presetZh) parts.push(PRESET_ZH);
  if (s.personaEnabled && s.persona.trim()) {
    parts.push('【全局人设】\n' + clip(substituteVariables(s.persona.trim(), context), MAX_PART_CHARS));
  }
  if (s.promptEnabled && s.prompt.trim()) {
    parts.push('【全局提示词】\n' + clip(substituteVariables(s.prompt.trim(), context), MAX_PART_CHARS));
  }
  const scope = (context && context.scope) || {};
  const cwd = typeof scope.cwd === 'string' ? scope.cwd : '';
  if (s.workspaceEnabled && cwd && s.workspacePrompts[cwd]) {
    parts.push('【工作区提示词】\n' + clip(substituteVariables(s.workspacePrompts[cwd], context), MAX_PART_CHARS));
  }
  const sid = typeof scope.sessionId === 'string' ? scope.sessionId : '';
  if (s.sessionEnabled && sid && s.sessionPrompts[sid]) {
    parts.push('【本会话提示词】\n' + clip(substituteVariables(s.sessionPrompts[sid], context), MAX_PART_CHARS));
  }
  const joined = parts.join('\n\n');
  return clip(joined, MAX_TOTAL_CHARS);
}

export function apply(ctx) {
  // The prompt section is the whole point of this plugin, but a host without
  // systemPrompt composition must not crash the panel or the fetch bridge.
  if (!ctx.systemPrompt || typeof ctx.systemPrompt.section !== 'function') return;
  const order = typeof ctx.systemPrompt.getSectionOrder === 'function'
    ? ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX') + 1
    : 100;
  try {
  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: 'global-prompt',
      order,
      interpolate: false,
      text: (context) => {
        // 只在会话首次组装时注入；后续轮次返回空串，避免累积超限
        const scopeNow = (context && context.scope) || {};
        if (typeof scopeNow.cwd === 'string' && scopeNow.cwd) lastScope.cwd = scopeNow.cwd;
        if (typeof scopeNow.sessionId === 'string' && scopeNow.sessionId) lastScope.sessionId = scopeNow.sessionId;
        const times = rememberScope(context && context.scope);
        if (times > 1) return '';
        return composePrompt(readState(), context);
      },
    }),
  );
  } catch {}

  const json = (obj) =>
    new Response(JSON.stringify(obj), {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });

  ctx.effect(() =>
    ctx.connection.fetch.register({
      path: '/api/global-prompt/state',
      methods: ['GET', 'POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        if (request.method === 'GET') {
          const s = readState();
          const scope = { cwd: lastScope.cwd, sessionId: lastScope.sessionId };
          return json({ ok: true, state: s, scope, preview: composePrompt(s, {}), preset: PRESET_ZH, version: VERSION });
        }
        let body = {};
        try { body = await request.json(); } catch { body = {}; }
        const patch = {};
        if (body.presetZh !== undefined) patch.presetZh = !!body.presetZh;
        if (body.personaEnabled !== undefined) patch.personaEnabled = !!body.personaEnabled;
        if (body.persona !== undefined) patch.persona = String(body.persona);
        if (body.promptEnabled !== undefined) patch.promptEnabled = !!body.promptEnabled;
        if (body.prompt !== undefined) patch.prompt = String(body.prompt);
        if (body.presets !== undefined) patch.presets = normalizePresets(body.presets);
        if (body.workspaceEnabled !== undefined) patch.workspaceEnabled = !!body.workspaceEnabled;
        if (body.workspacePrompts !== undefined) patch.workspacePrompts = normalizeMap(body.workspacePrompts, MAX_PART_CHARS);
        if (body.sessionEnabled !== undefined) patch.sessionEnabled = !!body.sessionEnabled;
        if (body.sessionPrompts !== undefined) patch.sessionPrompts = normalizeMap(body.sessionPrompts, MAX_PART_CHARS);
        const next = writeState(patch);
        const scope = { cwd: lastScope.cwd, sessionId: lastScope.sessionId };
        return json({ ok: true, state: next, scope, preview: composePrompt(next, {}), preset: PRESET_ZH, version: VERSION });
      },
    }),
  );
}
