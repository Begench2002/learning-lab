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

Edit `.env` if you want live AI and research. The keys stay on the server and are never sent to the browser. Do not commit `.env`.

## Local development

```bash
npm run build -w @learning-lab/shared
npm run dev
```

- Frontend: [http://127.0.0.1:5173](http://127.0.0.1:5173)
- Backend: [http://127.0.0.1:3001](http://127.0.0.1:3001)
- Health: [http://127.0.0.1:3001/api/health](http://127.0.0.1:3001/api/health)

The Vite dev server proxies `/api` to Fastify.

## Production (full-stack)

```bash
npm run build
npm start
```

Fastify serves the API and the built frontend from one process, so the deployed app is a single runnable web service. The default production URL is [http://127.0.0.1:3001](http://127.0.0.1:3001).

Set these server environment variables for live AI:

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Live roadmap, lesson, and tutor generation |
| `OPENAI_MODEL` | Chat model name, default `gpt-4o-mini` |
| `EXA_API_KEY` | Primary web research provider |
| `EXA_API_URL` | Optional Exa search endpoint override |
| `HOST` / `PORT` | Fastify bind address |

Without keys, submitting a topic creates a clearly labeled **Demo / offline** workspace. Sample workspaces remain available either way.

### Docker

```bash
docker build -t learning-lab .
docker run --rm -p 3001:3001 \
  -e OPENAI_API_KEY \
  -e EXA_API_KEY \
  learning-lab
```

### Render

`render.yaml` defines a Node web service that builds the monorepo and starts Fastify. Add `OPENAI_API_KEY` and `EXA_API_KEY` in the Render dashboard. The health check path is `/api/health`.

## GitHub Pages (static frontend)

The frontend can be hosted without Fastify. On GitHub Pages it:

- loads the Computer Architecture and Sanskrit sample workspaces
- keeps notes, drawings, progress, and tutor history in IndexedDB
- creates labeled demo workspaces locally
- answers tutor questions with the offline lesson-grounded tutor

Hash routing keeps refreshes working on a project Pages URL such as `https://begench2002.github.io/learning-lab/`.

```bash
npm run build:pages
```

That build sets `VITE_BASE_PATH=/learning-lab/`. The workflow in [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) runs the same build on pushes to `main` and deploys `packages/frontend/dist`.

In the GitHub repository settings, set Pages source to **GitHub Actions**.

To point a static frontend at a separately deployed Fastify server, build with `VITE_API_BASE=https://your-backend.example`.

## Tests

```bash
npm test
```

## Configuration

See [`.env.example`](.env.example). Only `.env.example` belongs in git.

## Architecture

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## License

MIT
