// @mastra/rag json strategy: a top-level key named "root" is removed from every
// chunk, so the chunks no longer match the structure of the input.
// No model or network calls.
import { MDocument } from '@mastra/rag';

const value = 'x'.repeat(30);

async function run(label, key) {
  const input = { [key]: { a: value, b: value } };
  const chunks = await MDocument.fromJSON(JSON.stringify(input)).chunk({ strategy: 'json', maxSize: 40 });
  const ok = chunks.every(c => Object.keys(JSON.parse(c.text))[0] === key);
  console.log(`${ok ? 'OK   ' : 'WRONG'}  ${label}  input: {"${key}":{"a":"x…","b":"x…"}}`);
  for (const c of chunks) console.log(`         chunk: ${c.text.replaceAll(value, 'x…')}`);
}

await run('CONTROL', 'config');
await run('CONTROL', 'Root');
await run('BUG    ', 'root');
