# @mastra/rag: json chunking drops a top-level key named "root"

With the json strategy, an object whose top-level key is `root` loses that key in every chunk. `{"root":{"a":…,"b":…}}` is chunked as `{"a":…}` and `{"b":…}`, while the same data under any other key (`config`, `Root`) keeps its wrapper: `{"config":{"a":…}}`.

So the chunks no longer match the structure of the input, and if the object has other top-level keys next to `root`, the children of `root` end up on the same level as those keys. Nothing is thrown.

Cause, in `packages/rag/src/document/transformers/json.ts`:

```ts
private createChunk(value: any, path: string[]): Record<string, any> {
  const chunk: Record<string, any> = {};
  RecursiveJsonTransformer.setNestedDict(chunk, path, value);
  return chunk.root ? chunk.root : chunk;
}
```

`'root'` is used internally as a placeholder path (`handleNestedObject` and `handleArray` pass `['root']`), and `createChunk` removes it again. A real key with the same name is removed too.

No model or network calls are needed.

## Run

```
npm install
node repro.mjs
```

## Output (@mastra/rag 2.8.3, Node v26.8.2)

```
OK     CONTROL  input: {"config":{"a":"x…","b":"x…"}}
         chunk: {"config":{"a":"x…"}}
         chunk: {"config":{"b":"x…"}}
OK     CONTROL  input: {"Root":{"a":"x…","b":"x…"}}
         chunk: {"Root":{"a":"x…"}}
         chunk: {"Root":{"b":"x…"}}
WRONG  BUG      input: {"root":{"a":"x…","b":"x…"}}
         chunk: {"a":"x…"}
         chunk: {"b":"x…"}
```

## Expected

The `root` row looks like the controls: `{"root":{"a":"x…"}}` and `{"root":{"b":"x…"}}`.

A possible fix is to stop using a name that can appear in user data as the placeholder, for example a `Symbol` or an explicit flag passed to `createChunk` that says "this path is the internal placeholder", and unwrap only in that case. I have not tried a change or run the package's test suite.
