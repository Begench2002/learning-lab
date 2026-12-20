# Learning Lab

Learning Lab is an open-source interactive learning platform. It combines structured lessons, KaTeX mathematics, validated interactive visualizations, handwriting canvases, local-first progress, and a context-aware tutor.

The app opens directly into the product. Two complete sample workspaces — **Computer Architecture** and **Sanskrit** — work without API keys. When `OPENAI_API_KEY` and `EXA_API_KEY` are configured on the server, new topics use live research and generation.

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Installation

```bash
npm install
cp .env.example .env
```

Edit `.env` if you want live AI and research. The keys stay on the server and are never sent to the browser.

## Local development

```bash
npm run build -w @learning-lab/shared
npm run dev
```

- Frontend: [http://127.0.0.1:5173](http://127.0.0.1:5173)
- Backend: [http://127.0.0.1:3001](http://127.0.0.1:3001)
- Health: [http://127.0.0.1:3001/api/health](http://127.0.0.1:3001/api/health)

The Vite dev server proxies `/api` to Fastify.

## Production

```bash
npm run build
npm start
```

Fastify serves the API and the built frontend from one process, so the deployed app is a single runnable web service. The default production URL is [http://127.0.0.1:3001](http://127.0.0.1:3001).

## Tests

```bash
npm test
```

## Configuration

See [`.env.example`](.env.example).

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Live roadmap, lesson, and tutor generation |
| `OPENAI_MODEL` | Chat model name, default `gpt-4o-mini` |
| `EXA_API_KEY` | Primary web research provider |
| `EXA_API_URL` | Optional Exa search endpoint override |
| `HOST` / `PORT` | Fastify bind address |

Without keys, submitting a topic creates a clearly labeled **Demo / offline** workspace. Sample workspaces remain available either way.

## Architecture

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## License

MIT
