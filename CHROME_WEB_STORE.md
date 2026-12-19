# Chrome Web Store Submission Details

Extension ID: `fkkimpklpgedomcheiojngaaaicmaidi`
URL: https://chromewebstore.google.com/detail/real-browser-mcp/fkkimpklpgedomcheiojngaaaicmaidi

Paste Summary + Description into the Chrome Web Store developer dashboard. The package short description lives in `extension/manifest.json` (`description`) and should stay in sync with Summary below.

## Item name
Real Browser MCP

## Summary (132 chars max)
Use Ollama or LM Studio in a Chrome side panel, or connect MCP agents to your existing tabs and signed-in sites.

## Description (16,000 chars max)

Real Browser MCP lets you use AI in the Chrome tabs where you’re already signed in. Ask a local model to help with the page in front of you, or connect a coding agent to the exact browser session where you found a bug.

LOCAL AI SIDE PANEL

Start Ollama or LM Studio on your computer and load a model that supports tool calling. Open the extension, choose Open local AI panel, then select Find models and Test tool calling. You can use the panel without Node.js, an MCP client or a cloud API key.

Try asking the panel to:
• Summarize the visible text on a dashboard.
• Scroll down and compare the next section.
• Fill a search field and stop before submitting.

You review each proposed click and text replacement. Scrolling and waiting happen automatically. Stop cancels future steps. Switching tabs or moving to another site interrupts the task. The panel works on the current page’s main document.

CONNECT A CODING AGENT WITH MCP

Use Cursor, Claude Code, Codex or another MCP client to verify a change behind SSO, inspect a console error, or take a screenshot. MCP tools also support navigation, tab management, network inspection and JavaScript execution.

For MCP mode, install Node.js 20 or newer and configure your client to run npx -y real-browser-mcp. Open the extension popup to check the connection. The local panel’s approval prompts apply only to panel tasks. Configure MCP approvals in your client.

PRIVACY AND CONTROL

The panel sends prompts, recent conversation and visible page information to the local server you select. MCP tool results go to your connected client. Choose trusted servers and clients, since they can forward data to other services. The extension keeps up to 200 recent network request records in memory across sites, even when no MCP client is connected. These include full URLs, which can contain sensitive information. A connected MCP client can request these records. The extension includes no analytics.

Open source and setup instructions
https://github.com/ofershap/real-browser-mcp

## Reviewer test instructions

Open a regular HTTPS page such as https://example.com. Start Ollama or LM Studio locally with a model that supports tool calling. Open the extension popup and choose Open local AI panel. Select Find models, choose the model and run Test tool calling. Ask the panel to summarize the heading and propose clicking the link. Reject the click and verify that the page stays open. No website account is required.

## Privacy policy URL
https://github.com/ofershap/real-browser-mcp/blob/main/PRIVACY.md

## Category
Developer Tools

## Language
English

## Single purpose description
Helps users inspect and interact with their existing Chrome tabs through a local AI side panel or a connected MCP agent.

## Permissions justification

### tabGroups
Organizes tabs used by the MCP agent so users can identify its work.

### tabs
Required to list, create, close, and focus browser tabs so the AI agent can navigate between pages.

### sidePanel
Displays the optional local chat and action approvals beside the authorized tab.

### activeTab
Required to interact with the currently active tab: snapshots, clicks, reading page content.

### scripting
Required to execute interaction commands (click, type, scroll, read DOM) in web pages via chrome.scripting.executeScript.

### debugger
Required for the browser_evaluate tool which executes JavaScript via Chrome DevTools Protocol. Also supports browser interaction through the Chrome DevTools Protocol.

### webRequest
Lets the MCP client diagnose failed requests by inspecting the last 200 completed requests across accessible sites. Records include URL, method, status, resource type and timestamp. This listener does not read response bodies.

### storage
Required to persist the WebSocket port configuration between browser sessions.

### alarms
Periodically checks whether the extension is disconnected from the local MCP server and retries the connection so users can resume browser tasks.

### host_permissions: <all_urls>
Required because the AI agent needs to interact with any website the user navigates to, not just specific domains.
