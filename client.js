window.__ModuleLoader__.load({
  id: 'dsh-global-prompt',
  factory: (require) => {
    const React = require('react');
    const h = React.createElement;
    const NS = 'global-prompt';
    const { useState, useEffect, useRef, useCallback } = React;

    const MUTED = 'var(--dsw-alias-text-secondary, #8b93a7)';
    const LINE = 'var(--dsw-alias-border-secondary, rgba(128,128,128,.22))';
    const BRAND = 'var(--dsw-alias-brand-primary, #4d6bfe)';

    function Icon({ size = 16 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
        h('line', { key: 'l1', x1: 3, y1: 6, x2: 21, y2: 6 }),
        h('line', { key: 'l2', x1: 3, y1: 12, x2: 21, y2: 12 }),
        h('line', { key: 'l3', x1: 3, y1: 18, x2: 21, y2: 18 }),
        h('circle', { key: 'c1', cx: 8, cy: 6, r: 2.4, fill: 'currentColor', stroke: 'none' }),
        h('circle', { key: 'c2', cx: 16, cy: 12, r: 2.4, fill: 'currentColor', stroke: 'none' }),
        h('circle', { key: 'c3', cx: 9, cy: 18, r: 2.4, fill: 'currentColor', stroke: 'none' })
      );
    }

    function Switch({ checked, onChange, disabled }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        disabled: !!disabled,
        onClick: () => onChange(!checked),
        style: {
          width: 46, height: 26, borderRadius: 13, border: 0, flex: 'none',
          cursor: disabled ? 'not-allowed' : 'pointer', padding: 0,
          background: checked ? BRAND : 'rgba(128,128,128,.35)',
          position: 'relative', transition: 'background .18s', opacity: disabled ? 0.5 : 1,
        },
      }, h('span', {
        style: {
          position: 'absolute', top: 3, left: checked ? 23 : 3,
          width: 20, height: 20, borderRadius: '50%', background: '#fff',
          transition: 'left .18s', boxShadow: '0 1px 3px rgba(0,0,0,.3)',
        },
      }));
    }

    function Row({ title, desc, checked, onChange, children }) {
      return h('div', {
        style: {
          border: '1px solid ' + LINE, borderRadius: 12, padding: '14px 16px',
          marginBottom: 12, background: 'var(--dsw-alias-bg-secondary, transparent)',
        },
      },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 14 } },
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { fontSize: 14, fontWeight: 500 } }, title),
            desc ? h('div', { style: { fontSize: 12, color: MUTED, marginTop: 3, lineHeight: 1.5 } }, desc) : null
          ),
          h(Switch, { checked: checked, onChange: onChange })
        ),
        checked && children ? h('div', { style: { marginTop: 12 } }, children) : null
      );
    }

    const areaStyle = {
      width: '100%', boxSizing: 'border-box', minHeight: 88, resize: 'vertical',
      padding: '10px 12px', fontSize: 13, lineHeight: 1.6, borderRadius: 9,
      border: '1px solid ' + LINE, background: 'var(--dsw-alias-bg-primary, rgba(0,0,0,.15))',
      color: 'inherit', fontFamily: 'inherit', outline: 'none',
    };


    function cmpVersion(a, b) {
      const pa = String(a || '').replace(/^v/, '').split('.').map((x) => Number(x) || 0);
      const pb = String(b || '').replace(/^v/, '').split('.').map((x) => Number(x) || 0);
      for (let i = 0; i < 3; i += 1) {
        const d = (pa[i] || 0) - (pb[i] || 0);
        if (d) return d > 0 ? 1 : -1;
      }
      return 0;
    }

    /**
     * 检查 GitHub 最新 Release。任何失败（离线、限流、404、CORS）都静默降级：
     * 不渲染任何东西、不弹错、不阻塞面板加载。
     */
    function UpdateBadge({ repo, current }) {
      const [latest, setLatest] = useState('');
      useEffect(() => {
        let alive = true;
        const key = 'dsh-update:' + repo;
        (async () => {
          try {
            const cached = JSON.parse(localStorage.getItem(key) || 'null');
            if (cached && Date.now() - cached.at < 6 * 3600 * 1000) {
              if (alive && cached.latest) setLatest(cached.latest);
              return;
            }
            const r = await fetch('https://api.github.com/repos/' + repo + '/releases/latest', {
              headers: { accept: 'application/vnd.github+json' },
            });
            if (!r.ok) return;
            const d = await r.json();
            const tag = String((d && d.tag_name) || '').replace(/^v/, '');
            if (!tag) return;
            try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), latest: tag })); } catch (e) {}
            if (alive) setLatest(tag);
          } catch (e) { /* 静默：更新检查失败不影响使用 */ }
        })();
        return () => { alive = false; };
      }, [repo]);
      if (!latest || !current || cmpVersion(latest, current) <= 0) return null;
      return h('a', {
        href: 'https://github.com/' + repo + '/releases/latest',
        target: '_blank',
        rel: 'noopener noreferrer',
        title: '有新版本：打开 Release 页，下载 tgz 后在插件页重装即可',
        style: {
          fontSize: 12, padding: '2px 8px', borderRadius: 999, textDecoration: 'none',
          color: '#1a7f37', background: 'rgba(46,160,67,.12)', border: '1px solid rgba(46,160,67,.3)',
        },
      }, 'v' + latest + ' 可用');
    }

    const miniBtn = {
      padding: '4px 10px', fontSize: 12, borderRadius: 8, cursor: 'pointer',
      border: '1px solid ' + LINE, background: 'transparent', color: 'inherit',
      fontFamily: 'inherit',
    };

    const inputStyle = {
      boxSizing: 'border-box', padding: '6px 10px', fontSize: 12.5, lineHeight: 1.5,
      borderRadius: 8, border: '1px solid ' + LINE,
      background: 'var(--dsw-alias-bg-primary, rgba(0,0,0,.15))',
      color: 'inherit', fontFamily: 'inherit', outline: 'none',
    };

    /** 「觉得好用点个 Star」：所有插件设置页统一的仓库入口。 */
    function RepoInvite() {
      return h('div', {
        style: {
          marginTop: 18, paddingTop: 14, borderTop: '1px solid ' + LINE,
          display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
          fontSize: 12.5, color: MUTED,
        },
      },
        h('span', { style: { color: '#f5a623' } }, '\u2605'),
        h('span', null, '觉得好用的话，点个 Star 吧'),
        h('a', {
          href: 'https://github.com/KunKun24/dsh-global-prompt',
          target: '_blank',
          rel: 'noopener noreferrer',
          style: { color: BRAND, textDecoration: 'none' },
        }, 'GitHub 仓库')
      );
    }

    function Panel() {
      const [state, setState] = useState(null);
      const [preview, setPreview] = useState('');
      const [preset, setPreset] = useState('');
      const [version, setVersion] = useState('');
      const [scope, setScope] = useState({ cwd: '', sessionId: '' });
      const [presetName, setPresetName] = useState('');
      const [status, setStatus] = useState('');
      const timer = useRef(null);

      const load = useCallback(async () => {
        try {
          const r = await fetch('/api/global-prompt/state', { credentials: 'same-origin' });
          const d = await r.json();
          if (d && d.ok) {
            setState(d.state);
            setPreview(d.preview || '');
            setPreset(d.preset || '');
            setVersion(d.version || '');
            if (d.scope) setScope(d.scope);
          }
        } catch (e) {
          setStatus('读取失败');
        }
      }, []);

      useEffect(() => { load(); }, [load]);

      const save = useCallback((patch) => {
        setState((prev) => ({ ...prev, ...patch }));
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(async () => {
          try {
            const current = { ...(stateRef.current || {}), ...patch };
            const r = await fetch('/api/global-prompt/state', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(current),
            });
            const d = await r.json();
            if (d && d.ok) {
              setPreview(d.preview || '');
              setStatus('已保存');
              setTimeout(() => setStatus(''), 1500);
            }
          } catch (e) {
            setStatus('保存失败');
          }
        }, 500);
      }, [state]);

      const stateRef = useRef(state);
      useEffect(() => { stateRef.current = state; }, [state]);

      const savePreset = useCallback(() => {
        const text = (state && state.prompt ? state.prompt : '').trim();
        if (!text) return;
        const list = (state.presets || []).slice(0, 11);
        const item = { id: Date.now().toString(36), name: presetName.trim() || '未命名模板', text };
        setPresetName('');
        save({ presets: [item, ...list] });
      }, [state, presetName, save]);

      const applyPreset = useCallback((item) => {
        const base = (state && state.prompt ? state.prompt : '').trim();
        const joined = base ? base + '\n\n' + item.text : item.text;
        save({ promptEnabled: true, prompt: joined });
        setStatus('已套用模板');
        setTimeout(() => setStatus(''), 1500);
      }, [state, save]);

      const removePreset = useCallback((id) => {
        save({ presets: (state.presets || []).filter((x) => x.id !== id) });
      }, [state, save]);

      const exportPresets = useCallback(() => {
        try {
          const blob = new Blob([JSON.stringify({ presets: state.presets || [] }, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'global-prompt-presets.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (e) { setStatus('导出失败'); }
      }, [state]);

      const importPresets = useCallback(async (event) => {
        const file = event.target.files && event.target.files[0];
        event.target.value = '';
        if (!file) return;
        try {
          const data = JSON.parse(await file.text());
          const incoming = Array.isArray(data) ? data : (data && data.presets) || [];
          const seen = new Set((state.presets || []).map((x) => x.id));
          const merged = (state.presets || []).slice();
          for (const item of incoming) {
            if (!item || typeof item.text !== 'string' || !item.text.trim()) continue;
            const id = String(item.id || '').slice(0, 40) || ('imp' + Math.random().toString(36).slice(2, 8));
            if (seen.has(id)) continue;
            seen.add(id);
            merged.push({ id, name: String(item.name || '导入的模板').slice(0, 40), text: item.text.slice(0, 2000) });
            if (merged.length >= 12) break;
          }
          save({ presets: merged });
          setStatus('已导入 ' + (merged.length - (state.presets || []).length) + ' 条模板');
          setTimeout(() => setStatus(''), 2000);
        } catch (e) { setStatus('导入失败：不是合法的 JSON'); }
      }, [state, save]);

      if (!state) {
        return h('div', { style: { padding: 32, color: MUTED, fontSize: 13 } }, '加载中…');
      }

      return h('div', { style: { padding: '20px 22px', maxWidth: 760, margin: '0 auto' } },
        h('div', { style: { marginBottom: 18 } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 } },
            h('div', { style: { fontSize: 17, fontWeight: 600 } }, '全局提示词'),
            h(UpdateBadge, { repo: 'KunKun24/dsh-global-prompt', current: version })
          ),
          h('div', { style: { fontSize: 12.5, color: MUTED, lineHeight: 1.6 } },
            '以下设置对你本人的所有对话生效，不会影响其他成员。')
        ),

        h(Row, {
          title: '中文回答思考',
          desc: preset ? '内置提示词：' + preset : '使用内置中文回答提示词',
          checked: state.presetZh,
          onChange: (v) => save({ presetZh: v }),
        }),

        h(Row, {
          title: '全局人设',
          desc: '设定 AI 的身份与语气，对每个对话生效',
          checked: state.personaEnabled,
          onChange: (v) => save({ personaEnabled: v }),
        },
          h('textarea', {
            value: state.persona,
            placeholder: '例如：你是一位严谨的技术顾问，回答简洁，直接给结论。',
            style: areaStyle,
            onChange: (e) => setState((p) => ({ ...p, persona: e.target.value })),
            onBlur: (e) => save({ persona: e.target.value }),
          })
        ),

        h(Row, {
          title: '全局提示词',
          desc: '附加的通用要求，例如输出格式、语言、禁忌；支持 {{date}} {{time}} {{weekday}} {{cwd}} 变量',
          checked: state.promptEnabled,
          onChange: (v) => save({ promptEnabled: v }),
        },
          h('textarea', {
            value: state.prompt,
            placeholder: '例如：今天是 {{date}}，回答末尾附上一句总结；不要使用 emoji。',
            style: areaStyle,
            onChange: (e) => setState((p) => ({ ...p, prompt: e.target.value })),
            onBlur: (e) => save({ prompt: e.target.value }),
          })
        ),

        (() => {
          const cwd = scope.cwd || '';
          const sid = scope.sessionId || '';
          const short = (k) => (k.length > 46 ? k.slice(0, 20) + '…' + k.slice(-18) : k);
          return h('div', null,
            h(Row, {
              title: '工作区提示词',
              desc: cwd ? '只对当前工作区（' + short(cwd) + '）的会话生效；打开一次该工作区的对话后出现' : '打开一次该工作区的对话后，这里才能设置',
              checked: state.workspaceEnabled !== false,
              onChange: (v) => save({ workspaceEnabled: v }),
            }, cwd ? h('textarea', {
              value: (state.workspacePrompts || {})[cwd] || '',
              placeholder: '例如：这个仓库统一用 TypeScript、提交信息用中文。',
              style: areaStyle,
              onChange: (e) => setState((p) => ({ ...p, workspacePrompts: { ...(p.workspacePrompts || {}), [cwd]: e.target.value } })),
              onBlur: (e) => save({ workspacePrompts: { ...(state.workspacePrompts || {}), [cwd]: e.target.value } }),
            }) : null),
            h(Row, {
              title: '本会话提示词',
              desc: sid ? '只对当前这个对话生效；编号 ' + sid.slice(0, 12) + '…' : '打开一次对话后出现（按会话编号保存）',
              checked: state.sessionEnabled !== false,
              onChange: (v) => save({ sessionEnabled: v }),
            }, sid ? h('textarea', {
              value: (state.sessionPrompts || {})[sid] || '',
              placeholder: '例如：这次只讨论部署，不要改代码。',
              style: areaStyle,
              onChange: (e) => setState((p) => ({ ...p, sessionPrompts: { ...(p.sessionPrompts || {}), [sid]: e.target.value } })),
              onBlur: (e) => save({ sessionPrompts: { ...(state.sessionPrompts || {}), [sid]: e.target.value } }),
            }) : null)
          );
        })(),

        h('div', {
          style: {
            marginTop: 16, padding: '14px 16px', borderRadius: 12,
            border: '1px solid ' + LINE, background: 'var(--dsw-alias-bg-secondary, transparent)',
          },
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 } },
            h('div', { style: { flex: 1 } },
              h('div', { style: { fontSize: 14, fontWeight: 500 } }, '模板库'),
              h('div', { style: { fontSize: 12, color: MUTED, marginTop: 3, lineHeight: 1.5 } },
                '把常用的提示词存成模板，之后一键套用；也可以导出成 JSON 备份或分享。')
            ),
            h('button', {
              type: 'button',
              onClick: exportPresets,
              style: { ...miniBtn },
            }, '导出'),
            h('label', { style: { ...miniBtn, cursor: 'pointer', display: 'inline-block' } },
              '导入',
              h('input', {
                type: 'file', accept: 'application/json,.json',
                style: { display: 'none' },
                onChange: importPresets,
              })
            )
          ),
          h('div', { style: { display: 'flex', gap: 8, marginTop: 10 } },
            h('input', {
              value: presetName,
              placeholder: '模板名，例如「代码审查」',
              onChange: (e) => setPresetName(e.target.value),
              style: { ...inputStyle, flex: 1 },
            }),
            h('button', {
              type: 'button',
              onClick: savePreset,
              disabled: !state.prompt.trim(),
              style: { ...miniBtn, opacity: state.prompt.trim() ? 1 : 0.5 },
            }, '存为模板')
          ),
          (state.presets && state.presets.length)
            ? h('div', { style: { marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 } },
                state.presets.map((item) => h('div', {
                  key: item.id,
                  style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 },
                },
                  h('div', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                    h('span', { style: { fontWeight: 500 } }, item.name),
                    h('span', { style: { color: MUTED } }, ' · ' + item.text.slice(0, 48) + (item.text.length > 48 ? '…' : ''))
                  ),
                  h('button', { type: 'button', onClick: () => applyPreset(item), style: miniBtn }, '套用'),
                  h('button', { type: 'button', onClick: () => removePreset(item.id), style: miniBtn }, '删除')
                ))
              )
            : h('div', { style: { marginTop: 10, fontSize: 12, color: MUTED } }, '还没有模板。先在「全局提示词」里写好，再存成模板。')
        ),

        h('div', {
          style: {
            marginTop: 16, padding: '12px 14px', borderRadius: 10,
            border: '1px dashed ' + LINE, fontSize: 12.5, lineHeight: 1.7, color: MUTED,
            whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          },
        },
          h('div', { style: { fontWeight: 600, color: 'inherit', marginBottom: 6 } }, '最终生效内容'),
          preview ? preview : '（当前未启用任何内容）'
        ),

        h(RepoInvite, { key: 'repo' }),

        status ? h('div', { style: { marginTop: 10, fontSize: 12, color: MUTED } }, status) : null
      );
    }

    function apply(ctx) {
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register({
          name: 'sidebar.panellist',
          id: NS,
          order: 15,
          locale: NS,
          label: () => '全局提示词',
        }, Icon)
      );
      ctx.slots.inject('main', () =>
        ctx.slots.register({
          name: 'main',
          key: NS,
          locale: NS,
        }, Panel)
      );
    }

    return { apply, inject: ['slots'] };
  },
});
