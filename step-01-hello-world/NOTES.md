# Step 01 notes

**Live `/mcp` URL:** _not deployed yet. After `npm run deploy`, paste it here, for example `https://learn-mcp-step-01.<your-subdomain>.workers.dev/mcp`._

## What is here

| File | What it does |
| --- | --- |
| `cloudflare.config.ts` | Names the Worker `learn-mcp-step-01`, sets the compatibility date (UTC) and points at the entry file. Replaces `wrangler.jsonc`. |
| `src/index.ts` | The Worker. Creates the MCP handler once, and a factory that builds a fresh `McpServer` for every request. Serves `/mcp`. |
| `src/tools.ts` | The two tools, `greet` and `get_time`, each with a Zod input and output schema, a description written for the model, and read-only annotations. |
| `test/mcp.test.ts` | Vitest tests that run inside the Workers runtime, including 20 concurrent `greet` calls that must each get their own name back. |
| `vite.config.ts`, `vitest.config.ts`, `tsconfig.json` | Build (Cloudflare's Vite plugin), test (Cloudflare's Vitest plugin) and type-check (TypeScript 7, `noEmit`) settings. |

## Run, test, deploy

```bash
npm install
npm run typecheck   # cf workers types && tsc
npm test            # 5 tests in the Workers runtime
npm run dev         # local server at http://localhost:8787/mcp
npx @modelcontextprotocol/inspector   # then connect to http://localhost:8787/mcp (Streamable HTTP)
npm run deploy      # cf deploy (sign in first with npx cf auth login)
```

## Why the server is built per request

If the `McpServer` were created once at module level, every request that the same Worker isolate handles at the same time would share it, along with whatever state it holds for the call in progress. Under load, one user's response could carry another user's data. Building it inside the factory means each request gets its own server, and nothing about a request outlives it.

## Practice

Practice: _your answers here, before opening the answers_

## Reflection

- What I learned: _in my own words_
- What was hard and how I got past it: _in my own words_
- What I will learn next on my own: _in my own words_
