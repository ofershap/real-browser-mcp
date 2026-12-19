// Serialized by chrome.scripting. Keep references in the isolated world, off the page DOM.
export function interact(origin, key, command) {
  if (location.origin !== origin || document.visibilityState !== 'visible')
    return { error: 'Tab or site changed. Start again.' };
  function describe(el) {
    const box = el.getBoundingClientRect();
    if (
      !box.width ||
      !box.height ||
      box.top >= innerHeight ||
      box.bottom <= 0 ||
      box.right <= 0 ||
      box.left >= innerWidth ||
      el.matches(':disabled') ||
      getComputedStyle(el).visibility !== 'visible'
    )
      return null;
    const field = el.matches('textarea,input');
    if (
      field &&
      (el.readOnly ||
        !['textarea', 'text', 'search'].includes(el.type) ||
        /password|one-time-code|cc-|credit|secret|token|otp/i.test(
          [el.autocomplete, el.name, el.id, el.placeholder].join(' '),
        ))
    )
      return null;
    const label = (
      el.getAttribute('aria-label') ||
      el.innerText ||
      el.labels?.[0]?.innerText ||
      el.placeholder ||
      el.title ||
      el.tagName
    )
      .trim()
      .slice(0, 120);
    return { kind: field ? 'type' : 'click', label, href: el.href ? String(el.href) : '' };
  }
  if (!command) {
    const controls = [];
    const refs = new Map();
    for (const el of document.querySelectorAll('button,a[href],input,textarea,[role=button]')) {
      const info = describe(el);
      if (!info || (info.href && !/^https?:/.test(info.href))) continue;
      const ref = 'e' + controls.length;
      if (info.href.length > 2048) continue;
      controls.push({
        ref,
        kind: info.kind,
        label: info.label,
        href: info.href ? new URL(info.href).origin : '',
      });
      refs.set(ref, { el, info });
      if (controls.length === 70) break;
    }
    globalThis.__realBrowserLocal = { key, refs, url: location.href };
    const text = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let length = 0;
    while (walker.nextNode() && length < 6000) {
      const node = walker.currentNode;
      if (
        !node.data.trim() ||
        node.parentElement.closest('script,style,textarea,[contenteditable],input')
      )
        continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      if (
        !box.width ||
        box.bottom <= 0 ||
        box.top >= innerHeight ||
        getComputedStyle(node.parentElement).visibility !== 'visible'
      )
        continue;
      const value = node.data.trim().slice(0, 6000 - length);
      text.push(value);
      length += value.length;
    }
    return { title: document.title.slice(0, 180), text: text.join(' '), controls };
  }
  const state = globalThis.__realBrowserLocal;
  if (state?.key !== key || state.url !== location.href)
    return { error: 'Page changed. Start again.' };
  delete globalThis.__realBrowserLocal;
  if (command.name === 'scroll') {
    scrollBy(0, innerHeight * (command.direction === 'up' ? -0.8 : 0.8));
    return { ok: true };
  }
  const entry = state.refs.get(command.ref);
  if (
    !entry ||
    !entry.el.isConnected ||
    command.name !== entry.info.kind ||
    JSON.stringify(describe(entry.el)) !== JSON.stringify(entry.info)
  )
    return { error: 'Control changed. Start again.' };
  const el = entry.el;
  if (command.name === 'click') el.click();
  else {
    const proto =
      el.tagName === 'INPUT' ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, command.text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  return { ok: true };
}

export function browser(tab, signal) {
  const origin = new URL(tab.url).origin;
  let documentId, key;
  async function call(command) {
    const current = await chrome.tabs.get(tab.id);
    if (
      !current.active ||
      current.windowId !== tab.windowId ||
      new URL(current.url).origin !== origin
    )
      throw Error('Tab or site changed. Start again.');
    signal.throwIfAborted();
    const [response] = await chrome.scripting.executeScript({
      target: command ? { tabId: tab.id, documentIds: [documentId] } : { tabId: tab.id },
      func: interact,
      args: [origin, key, command || null],
    });
    if (!response?.result || response.result.error)
      throw Error(response?.result?.error || 'Unable to access this page.');
    documentId = response.documentId;
    return response.result;
  }
  return {
    observe: () => {
      key = crypto.randomUUID();
      return call();
    },
    async execute(next) {
      if (next.name !== 'wait') await call(next);
      await new Promise((resolve) => setTimeout(resolve, next.name === 'wait' ? 1000 : 500));
    },
  };
}
