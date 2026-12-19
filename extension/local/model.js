export const ports = { ollama: 11434, lmstudio: 1234 };

export function provider(kind, port, signal) {
  if (!Object.hasOwn(ports, kind) || !Number.isInteger(port) || port < 1 || port > 65535)
    throw Error('Choose a local provider and port from 1 to 65535.');
  const native = kind === 'ollama';

  async function request(path, body) {
    const response = await fetch('http://127.0.0.1:' + port + path, {
      method: body ? 'POST' : 'GET',
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.any([signal, AbortSignal.timeout(body ? 120000 : 8000)]),
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    if (!response.ok)
      throw Error(
        'Local server HTTP ' + response.status + '. Check the model and server access settings.',
      );
    const data = await response.json();
    if (data.error) throw Error(data.error.message || String(data.error));
    return data;
  }

  return {
    async list() {
      const data = await request(native ? '/api/tags' : '/v1/models');
      const names = native
        ? data.models.filter((m) => !m.remote_model && !m.remote_host).map((m) => m.name)
        : data.data.map((m) => m.id);
      return names.filter((name) => typeof name === 'string' && name && !/:.*cloud/i.test(name));
    },
    async chat(model, messages, tools, noThink) {
      const data = await request(native ? '/api/chat' : '/v1/chat/completions', {
        model,
        messages,
        tools,
        stream: false,
        ...(native && noThink ? { think: false } : {}),
      });
      const message = native ? data.message : data.choices?.[0]?.message;
      if (!message) throw Error('Missing assistant message.');
      return message;
    },
  };
}

export function tool(name, description, properties = {}) {
  return {
    type: 'function',
    function: {
      name,
      description,
      parameters: {
        type: 'object',
        properties,
        required: Object.keys(properties),
        additionalProperties: false,
      },
    },
  };
}

export function action(message, tools) {
  if (!message.tool_calls?.length) {
    if (!message.content?.trim()) throw Error('Model returned no answer or action.');
    return null;
  }
  if (message.tool_calls.length !== 1) throw Error('Expected one tool call at a time.');
  const fn = message.tool_calls[0].function;
  const schema = tools.find((t) => t.function.name === fn.name)?.function.parameters;
  if (!schema) throw Error('Unknown action.');
  const args = typeof fn.arguments === 'string' ? JSON.parse(fn.arguments) : fn.arguments;
  if (
    !args ||
    typeof args !== 'object' ||
    Array.isArray(args) ||
    Object.keys(args).length !== schema.required.length ||
    !schema.required.every(
      (key) =>
        Object.hasOwn(args, key) &&
        typeof args[key] === 'string' &&
        args[key].length <= 2000 &&
        (!schema.properties[key].enum || schema.properties[key].enum.includes(args[key])),
    )
  )
    throw Error('Invalid arguments for ' + fn.name);
  return { name: fn.name, ...args };
}

export async function probe(client, model, noThink) {
  const tools = [
    tool('check_connection', 'Return the supplied code', { code: { type: 'string' } }),
  ];
  const reply = await client.chat(
    model,
    [{ role: 'user', content: 'Call check_connection exactly once with code "ready".' }],
    tools,
    noThink,
  );
  if (action(reply, tools)?.code !== 'ready')
    throw Error('Tool test failed. Try a tool-capable model.');
}
