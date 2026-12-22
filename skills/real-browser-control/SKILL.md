---
name: real-browser-control
description: >
  Connect an AI coding agent to the user's REAL Chrome via Real Browser MCP
  (local MCP server + Chrome extension over localhost WebSocket). Use for
  live UI verification, already-open tabs, existing cookies/SSO/2FA, staging
  admin panels, and any task where headless Playwright or a cloud agentic
  browser would miss the human's session. Triggers: control my chrome, real
  browser MCP, use my logged-in browser, not headless, verify in the browser
  I have open, click with my SSO session, agentic browser but real Chrome,
  Chrome extension MCP. Skip for CI, parallel clean runs, or unattended
  scraping. Extension must show green connected. Prefer browser_snapshot;
  avoid browser_evaluate on strict-CSP sites (GitHub, Google).
license: MIT
metadata:
  author: ofershap
  tags: mcp, chrome, real-browser, agentic-browser, sso, extension
---

# Real Browser MCP control

Drive the user's **actual** Chrome profile through Real Browser MCP. This is not a headless browser, not Playwright's fresh Chromium, and not a cloud agentic browser VM.

## Why this exists

Most agent browser stacks give the agent a new browser. Coding agents usually need the Chrome window the human already authenticated: SSO cookies, staging sessions, the bug already reproduced in a tab.

[Chrome DevTools MCP auto-connect](https://developer.chrome.com/docs/devtools/agents/use-cases/auto-connect) can also reach that session on Chrome 144+ without an extension after the user enables remote debugging and approves the connection in Chrome. The Chrome 136 restriction applies to manual `--remote-debugging-port` and `--remote-debugging-pipe` on the default Chrome data directory, not auto-connect. Real Browser MCP uses an MV3 extension and localhost WebSocket in MCP mode without requiring that remote-debugging setup.

## When to use vs alternatives

| Need | Real Browser MCP | Playwright / headless MCP | Cloud agentic browser | Chrome DevTools MCP (CDP) |
| ---- | ---------------- | ------------------------- | --------------------- | ------------------------- |
| Human's existing logins / SSO | Yes | Replay or inject state | Separate login | Yes, with auto-connect |
| Tab already open with the bug | Yes | New window | Remote session | Yes, with auto-connect |
| Standalone Ollama / LM Studio side panel | Yes, on the active tab; no Node.js or MCP client | No | No | No |
| CI / repeatable clean runs | No | Yes | Sometimes | Weak fit |
| Local coding-agent verify loop | Yes | Possible but cold start | Not local IDE-native | Debugging-oriented |

If the user says "agentic browser" but means "use my Chrome that is already logged in," choose Real Browser MCP.

## Prerequisites

1. MCP server: `npx -y real-browser-mcp`
2. [Chrome extension](https://chromewebstore.google.com/detail/real-browser-mcp/fkkimpklpgedomcheiojngaaaicmaidi) installed; popup green = connected
3. `browser_tabs` action `list` to confirm the bridge

## Tools

| Tool | When to use |
| ---- | ----------- |
| `browser_navigate` | Open a URL in the active tab |
| `browser_tabs` | List, create, focus, or close tabs |
| `browser_snapshot` | Accessibility tree + refs (default first step) |
| `browser_screenshot` | Visual proof; heavier than snapshot |
| `browser_click` / `browser_click_text` | Act on ref or visible text |
| `browser_type` | Fill inputs (contentEditable needs care) |
| `browser_press_key` | Enter, Escape, shortcuts |
| `browser_scroll` / `browser_wait` | Lazy feeds, SPAs, overlays |
| `browser_text` / `browser_find` | Read content or locate elements |
| `browser_console` / `browser_network` | Debug failures |
| `browser_evaluate` | Last resort; breaks CSP sites and shows debugger banner |
| `browser_handle_dialog` | Register before alert/confirm/prompt |

## Workflow

1. `browser_tabs` → confirm connection; focus the tab the user cares about.
2. Stay on the current page when the bug is already reproduced; navigate only when needed.
3. `browser_snapshot` (optional `selector`) → collect refs.
4. Interact with refs (`browser_click`, `browser_type`, `browser_click_text` for menus).
5. After navigation, scroll, or overlay: snapshot again (refs go stale).
6. Dropdowns: click trigger → wait ~400ms → read menu → click option.
7. Verify with snapshot or `browser_text`, not screenshot alone.

## Defaults

- Reading: `browser_snapshot` compact mode; scope large pages with `selector`.
- Never close tabs you did not create; never leave the user's work tab without asking.
- CSP-heavy sites: no `browser_evaluate`; use click/type/snapshot.
- Social feeds: scroll 2000–3000px, wait ~2s, re-snapshot.

## Error scenarios

| Symptom | Action |
| ------- | ------ |
| Tools fail / timeout | Extension disconnected. Ask user to open popup (green ON) and matching `WS_PORT`. |
| Wrong page or account | `browser_tabs` list + focus; confirm work vs personal Chrome profile. |
| Stale ref errors | Re-run `browser_snapshot` after DOM changes. |
| `browser_evaluate` blocked | Stop evaluate; use snapshot + click/type. |
| contentEditable did not update | Reload page and re-type; do not rely on `clear: true` alone. |
| User asked for CI automation | Switch recommendation to Playwright MCP (or similar), not this skill. |
