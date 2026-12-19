# Privacy Policy — Real Browser MCP

## Local connections

The extension connects to a local MCP server over WebSocket. When you choose the standalone panel, it can also contact Ollama or LM Studio on 127.0.0.1. The extension includes no analytics, tracking or vendor account. A local endpoint can forward data elsewhere. Review the model server and MCP client you use.

## Standalone panel

Finding models and testing a tool call send no tab contents. Running a task sends your prompt, recent conversation, page title, visible text, and control labels and link origins to the selected server. This may include personal information from authenticated pages. The transcript is kept in panel memory. The server may log requests. Website actions may send data to the website.

## MCP mode

- **Page content:** DOM structure, text content, and accessibility information of web pages you visit — only when requested by your AI agent via the local MCP server.
- **Tab information:** URLs, titles, and active state of your browser tabs.
- **Console messages:** JavaScript console output from web pages.
- **Network requests:** URLs, methods, and status codes of HTTP requests made by web pages.
- **Screenshots:** Visual captures of the visible browser tab.

Tool results go to the connected MCP client via the local server. Its provider and retention settings govern further processing.

## Storage

The extension uses Chrome local storage for configuration such as the MCP port. The panel does not persist chats to disk.

## Changes to this policy

Updates to this privacy policy will be posted at: https://github.com/ofershap/real-browser-mcp/blob/main/PRIVACY.md

## Contact

For questions about this privacy policy, open an issue at: https://github.com/ofershap/real-browser-mcp/issues
