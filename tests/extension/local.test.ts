import { afterEach, expect, it, vi } from 'vitest';
import { provider, probe, action, tool } from '../../extension/local/model.js';
import { run } from '../../extension/local/agent.js';
import { browser } from '../../extension/local/tab.js';

afterEach(() => vi.unstubAllGlobals());
const call = (name: string, args: unknown) => ({
  tool_calls: [{ function: { name, arguments: args } }],
});
const signal = new AbortController().signal;
it.each(['ollama', 'lmstudio'])('discovers models and probes %s', async (kind) => {
  const native = kind === 'ollama';
  const reply = call('check_connection', native ? { code: 'ready' } : '{"code":"ready"}');
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json(
        native
          ? { models: [{ name: 'qwen' }, { name: 'qwen:cloud' }] }
          : { data: [{ id: 'qwen' }] },
      ),
    )
    .mockResolvedValueOnce(
      Response.json(native ? { message: reply } : { choices: [{ message: reply }] }),
    );
  vi.stubGlobal('fetch', fetch);
  const client = provider(kind, 1234, signal);
  expect(await client.list()).toEqual(['qwen']);
  await probe(client, 'qwen', true);
  const [url, opts] = fetch.mock.calls[1];
  expect(url).toBe('http://127.0.0.1:1234' + (native ? '/api/chat' : '/v1/chat/completions'));
  expect(opts.redirect).toBe('error');
  expect(JSON.parse(opts.body).think).toBe(native ? false : undefined);
});
it('rejects invalid ports and unsupported tools', async () => {
  expect(() => provider('ollama', 70000, signal)).toThrow();
  await expect(probe({ chat: async () => ({ content: 'ok' }) }, 'model', false)).rejects.toThrow();
  expect(() => action(call('browser_evaluate', {}), [])).toThrow();
  expect(() => action(call('wait', { extra: true }), [tool('wait')])).toThrow();
});
function fixture() {
  return {
    client: { chat: vi.fn().mockResolvedValue(call('click', { ref: 'e1' })) },
    model: 'qwen',
    task: 'open',
    noThink: true,
    signal,
    observe: vi.fn().mockResolvedValue({ controls: [{ ref: 'e1', kind: 'click' }] }),
    execute: vi.fn(),
    approve: vi.fn().mockResolvedValue(true),
  };
}
it('observes again after approval', async () => {
  const f = fixture();
  f.client.chat
    .mockResolvedValueOnce(call('click', { ref: 'e1' }))
    .mockResolvedValueOnce({ content: 'done' });
  expect(await run(f)).toBe('done');
  expect(f.execute).toHaveBeenCalledTimes(1);
  expect(f.observe).toHaveBeenCalledTimes(2);
  expect(f.approve).toHaveBeenCalledOnce();
});
it('blocks unapproved actions', async () => {
  const f = fixture();
  f.approve.mockResolvedValue(false);
  await expect(run(f)).rejects.toThrow('declined');
  expect(f.execute).not.toHaveBeenCalled();
});
it('aborts before dispatch even if the model replies late', async () => {
  const f = fixture();
  const controller = new AbortController();
  f.client.chat.mockImplementation(() => {
    controller.abort();
    return call('scroll', { direction: 'down' });
  });
  await expect(run({ ...f, signal: controller.signal })).rejects.toThrow();
  expect(f.execute).not.toHaveBeenCalled();
});
it('bounds repetition', async () => {
  const f = fixture();
  await expect(run(f)).rejects.toThrow('repeated');
  expect(f.execute).toHaveBeenCalledTimes(2);
});
it('pins actions to a document and stops on site or tab change', async () => {
  const tab = { id: 1, windowId: 2, url: 'https://example.org/', active: true };
  const get = vi.fn().mockResolvedValue(tab);
  const executeScript = vi.fn().mockResolvedValue([{ documentId: 'doc', result: { ok: true } }]);
  vi.stubGlobal('chrome', { tabs: { get }, scripting: { executeScript } });
  const session = browser(tab, signal);
  await session.observe();
  await session.execute({ name: 'click', ref: 'e1' });
  expect(executeScript.mock.calls[1][0].target).toEqual({ tabId: 1, documentIds: ['doc'] });
  get.mockResolvedValue({ ...tab, active: false });
  await expect(session.observe()).rejects.toThrow();
  get.mockResolvedValue({ ...tab, url: 'https://example.net/' });
  await expect(session.observe()).rejects.toThrow();
  expect(executeScript).toHaveBeenCalledTimes(2);
});
