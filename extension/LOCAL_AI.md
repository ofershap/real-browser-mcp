# Local AI on your current Chrome tab

Use Chrome 116 or later with extension version 1.5.0 or higher. The existing MCP connection runs independently. A gray MCP status dot is fine for local tasks. Avoid running another agent on the same tab.

1. Install [Real Browser MCP](https://chromewebstore.google.com/detail/real-browser-mcp/fkkimpklpgedomcheiojngaaaicmaidi). If the store still has an older version, download and extract [main](https://github.com/ofershap/real-browser-mcp/archive/refs/heads/main.zip). Disable any duplicate store copy during testing. Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the extracted **extension** directory. Reload ordinary web tabs if needed.
2. Start a trusted local server with a locally downloaded tool-capable model. For Ollama, check `ollama list` and use port 11434. For LM Studio, load the model, open Developer, start the local server on port 1234 and keep LAN sharing off. The panel supports loopback servers without API-key authentication.
3. Open a regular website, click Real Browser MCP, then **Open local AI panel**. Choose the provider and port, **Find models**, select a model and **Test tool calling**. This requests one harmless function call without sending page content. If your Ollama model rejects the thinking option, uncheck it and retry.
4. Try a read-only task on a familiar page. Ask “What is the heading and the first visible link?” Compare the result to the page. Then try “Scroll down once and describe the new text.” On a nonsensitive signed-in page ask about a visible label unique to that account.
5. Try “Type hello in the search field and stop before submitting.” Decline first and verify the page is unchanged. Retry and review the proposed input before approving. Sites may react immediately to edits or clicks. Stop cancels pending inference and future steps. It cannot undo a dispatched action.

## Scope and limits

The panel shares visible text, control labels and link origins, including private information displayed on screen. Check the origin before pressing Run. Recent turns stay in panel memory and are reused for the same tab, origin and model. Clear removes the transcript. Each run allows up to 12 model calls. Scroll and wait are automatic. Every click or field replacement needs approval. Never enter secrets into chat. Page text may contain malicious instructions.

The standalone tool set excludes arbitrary code, console, network, uploads, screenshots and tab management. Only the visible top-level document is supported. Complex editors, iframes, new-tab links and sites requiring trusted keyboard events can require manual help. A tab switch or origin change interrupts the run. An approved link may navigate elsewhere before the run stops. These constraints apply to the panel only. Existing MCP clients retain their own access.

## Connection troubleshooting

The panel connects to 127.0.0.1 and rejects redirects. Check the port and server logs. For a 403 from Ollama on macOS, copy the actual extension ID from chrome://extensions, quit Ollama, then run:

```sh
launchctl setenv OLLAMA_ORIGINS "chrome-extension://YOUR_EXTENSION_ID"
open -a Ollama
```

Replace the placeholder first. This sets the allowed additional origins for the login session. Preserve any other origins you need. For LM Studio, check local server access settings and the OpenAI-compatible endpoint. Avoid exposing a server to other machines. A successful tool test checks the response format only. Verify actions manually before trusting a model.
