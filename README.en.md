# dsh-global-prompt · Global system prompt

[**简体中文**](README.md) · [English](README.en.md)

![version](https://img.shields.io/badge/version-1.3.0-blue)
![license](https://img.shields.io/badge/license-MIT-2ea44f)
![dsh](https://img.shields.io/badge/DSH-%E2%89%A50.2.0--rc.2-6f42c1)
[![downloads](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/KunKun24/dsh-plugin-stats/main/badges/dsh-global-prompt.json)](https://github.com/KunKun24/dsh-plugin-stats)

Write your standing instructions once — every new conversation picks them up automatically.

![全局提示词面板演示](assets/demo-1.2.0.gif)

> A DeepSeek Harness (DSH) plugin for DSH 0.2.0-rc.2 or newer (tested across 0.2.0-rc.2 → 0.2.3).

## What it does

Keeps "things the model should always know" in one place: tone, output format, hard rules, or a fixed persona. Set it once, it applies to every new chat, and it is injected in the first turn only — no token cost afterwards.

## Features

- **Global prompt**: extra requirements injected as their own system-prompt paragraph
- **Global persona**: identity and tone for the assistant, toggled independently
- **Chinese reasoning preset**: one-click "请用中文进行思考回答"
- **Effective content preview**: shows exactly what will be injected
- **Preset library**: save the current prompt as a template, apply it in one click; up to 12 entries with JSON export / import
- **Template variables**: `{{date}}`, `{{time}}`, `{{weekday}}`, `{{cwd}}` expand to today's date, time, weekday and the session's working directory at injection time
- **Update badge**: compares against the latest GitHub Release and shows `vX.Y.Z available` (silent when the check fails)
- Toggle anything off instantly; changes apply without a restart

## Installation

**Option 1 — plugin marketplace (recommended)**

Search `dsh-global-prompt` in DSH's plugin marketplace.

**Option 2 — release tarball**

```bash
dsh plugin --profile web add https://github.com/KunKun24/dsh-global-prompt/releases/download/v1.1.1/dsh-global-prompt-1.1.1.tgz
```

**Option 3 — local source**

```bash
dsh plugin --profile web add link:/path/to/dsh-global-prompt
```

Reload the page; a "全局提示词" entry appears in the sidebar.

## Usage

1. Sidebar → "全局提示词"
2. Enable a switch and write the content (or turn on the Chinese reasoning preset)
3. Check "最终生效内容" to see the injected text
4. Start a new conversation

## Configuration

| Option | Meaning |
| --- | --- |
| Chinese reasoning preset | Built-in "please reason in Chinese" |
| Global persona | Custom identity and tone |
| Global prompt | Extra requirements such as format, language, taboos |
| Preset library | Save / apply / import / export reusable prompts |

Limits: 4000 characters total, 2000 per field, so the context window is not squeezed.

## Compatibility & trade-offs

- Injected in the **first turn only**
- Placed after the deployment persona; deployment config is never overridden
- Scope handling avoids the Cordis guard-proxy `JSON.stringify` trap, so messages keep sending

## Data & privacy

Stored locally in your profile data directory (`global-prompt.json`). Nothing is uploaded, nothing is measured.

## Version & author

- Version **1.1.1** ([changelog](CHANGELOG.md))
- Author: 困困 (KunKun) · GitHub [@KunKun24](https://github.com/KunKun24) · Telegram [@sad1881](https://t.me/sad1881)
- License: [MIT](LICENSE)

Contains AIGC-assisted code, reviewed line by line and verified on a real instance.
