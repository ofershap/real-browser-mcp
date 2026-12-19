import { ports, probe, provider } from './model.js';
import { run } from './agent.js';
import { browser } from './tab.js';

const ui = Object.fromEntries(Array.from(document.querySelectorAll('[id]'), (el) => [el.id, el]));
let controller,
  ready = false,
  tab,
  conversation = [],
  thread;
const status = (value) => {
  ui.status.textContent = value;
};
function log(text, kind = '') {
  const div = document.createElement('div');
  div.dir = 'auto';
  div.textContent = text;
  div.className = kind;
  ui.log.append(div);
  ui.log.scrollTop = ui.log.scrollHeight;
}

function refresh() {
  ui.run.disabled = !!controller || !ready || !tab || !ui.task.value.trim();
  ui.test.disabled = !ui.model.value;
  ui.stop.hidden = !controller;
  ui.settings.disabled = ui.task.disabled = ui.clear.disabled = !!controller;
}
async function active() {
  const [current] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (
    controller &&
    tab &&
    (tab.id !== current?.id ||
      (tab.url !== current?.url &&
        new URL(tab.url).origin !== new URL(current.url || 'about:blank').origin))
  )
    controller.abort();
  tab = /^https?:/.test(current?.url) ? current : null;
  ui.site.textContent = tab ? new URL(tab.url).origin : 'Choose a regular website tab.';
  refresh();
}
chrome.tabs.onActivated.addListener(active);
chrome.tabs.onUpdated.addListener((id, change) => {
  if (id === tab?.id && change.url) active();
});
window.addEventListener('pagehide', () => controller?.abort());

function invalidate() {
  ready = false;
  status('Test the selected model to enable tasks.');
  refresh();
}
ui.kind.onchange = () => {
  ui.port.value = ports[ui.kind.value];
  ui.thinking.hidden = ui.kind.value !== 'ollama';
  ui.port.oninput();
};
ui.port.oninput = () => {
  ui.model.replaceChildren();
  invalidate();
  status('Find models on your local server.');
};
ui.model.onchange = ui.fast.onchange = invalidate;
ui.task.oninput = refresh;
ui.clear.onclick = () => {
  conversation = [];
  ui.log.replaceChildren();
  ui.task.value = '';
  refresh();
};
ui.stop.onclick = () => controller?.abort();

async function busy(label, fn) {
  if (controller) return;
  controller = new AbortController();
  const { signal } = controller;
  refresh();
  status(label);
  try {
    const client = provider(ui.kind.value, ui.port.valueAsNumber, signal);
    await fn(client, signal);
  } catch (error) {
    status(
      signal.aborted
        ? 'Stopped. Check the page before continuing.'
        : error.message === 'Failed to fetch'
          ? 'Cannot connect. Check the local port, server and extension access.'
          : error.message,
    );
  } finally {
    controller = null;
    ui.approval.hidden = true;
    refresh();
  }
}
ui.connect.onclick = () =>
  busy('Looking for local models…', async (client) => {
    ready = false;
    ui.model.replaceChildren();
    for (const name of await client.list()) ui.model.add(new Option(name, name));
    status(
      ui.model.value
        ? 'Choose a model and test tool calling.'
        : 'No local models found. Download or load a model first.',
    );
  });
ui.test.onclick = () =>
  busy('Testing a harmless tool call…', async (client) => {
    ready = false;
    await probe(client, ui.model.value, ui.fast.checked);
    ready = true;
    document.querySelector('details').open = false;
    status('Ready · ' + ui.model.value);
  });

function approve(next, target, origin, signal) {
  ui.description.textContent = [
    origin,
    next.name === 'type' ? 'Replace text in' : 'Click',
    JSON.stringify(target.label),
    target.href,
    next.text === undefined ? '' : JSON.stringify(next.text),
  ]
    .filter(Boolean)
    .join(' ');
  ui.approval.hidden = false;
  status('Waiting for approval');
  return new Promise((resolve) => {
    function cancel() {
      finish(false);
    }
    function finish(allowed) {
      signal.removeEventListener('abort', cancel);
      ui.approval.hidden = true;
      ui.allow.onclick = ui.deny.onclick = null;
      resolve(allowed);
    }
    signal.addEventListener('abort', cancel, { once: true });
    ui.allow.onclick = () => finish(true);
    ui.deny.onclick = cancel;
  });
}
ui.run.onclick = () =>
  busy('Reading tab…', async (client, signal) => {
    const pinned = tab;
    const task = ui.task.value.trim();
    const model = ui.model.value;
    const site = new URL(pinned.url).origin;
    const target = browser(pinned, signal);
    const scope = JSON.stringify([pinned.id, site, ui.kind.value, ui.port.value, model]);
    if (thread !== scope) {
      conversation = [];
      ui.log.replaceChildren();
      thread = scope;
    }
    log(task, 'user');
    ui.task.value = '';
    const answer = await run({
      client,
      signal,
      task,
      model,
      conversation,
      noThink: ui.fast.checked,
      observe: async () => {
        status('Working · ' + model);
        return target.observe();
      },
      approve: (next, control) => approve(next, control, site, signal),
      execute: async (next, page) => {
        log(
          next.name +
            ' · ' +
            (page.controls.find((c) => c.ref === next.ref)?.label || next.direction || site),
          'step',
        );
        await target.execute(next);
      },
    });
    conversation = [
      ...conversation,
      { role: 'user', content: task },
      { role: 'assistant', content: answer.slice(0, 3000) },
    ].slice(-6);
    log(answer);
    status('Finished · ' + model);
  });
active();
