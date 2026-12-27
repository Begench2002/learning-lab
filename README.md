# Learning Lab

Learning Lab is an open-source interactive learning platform. It combines structured lessons, KaTeX mathematics, validated interactive visualizations, handwriting canvases, local-first progress, and a context-aware tutor.

The app opens directly into the product. Two complete sample workspaces — **Computer Architecture** and **Sanskrit** — work without API keys. When `OPENAI_API_KEY` and `EXA_API_KEY` are configured on the server, new topics use live research and generation.

## Study in the browser

Start on `#/`. Type a subject or open a course. **Search** (Ctrl or ⌘ + K) finds courses, instructors and lessons in this browser. The library reopens a recent lesson or code draft and offers the next lesson after completion.

- **Practice** at `#/practice` groups labs, quizzes, flashcards and sketches by course. An activity opens in the lesson that explains it.
- **Notebook** at `#/notebook` brings course and lesson notes together. Try recalling an idea before showing the saved note. The answer you compare with it is temporary.
- **UC San Diego CSE 100** at `#/cse100` is an [independent guide](packages/frontend/src/cse100/README.md). Change section to check available public materials. Listed faculty and dates are separate from the practice. There is no university sign-in.
- For another class, open **Course details** and add a school, course, instructor or term. **Add materials** accepts links and files. Review the topic and any text excerpts, then choose a local outline or a server request. PDF and slide content stays in the original on this device. The request includes only their names and file types.

The two authored samples and independent activities work without provider keys. Load the required route while connected to a server that can serve its assets. The app has no service worker for a cold offline launch.

## Requirements

- Node.js 20 or newer. Node.js 22 or newer avoids engine warnings from the current development dependencies.
- npm 10 or newer

## Installation

```bash
npm ci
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

Without keys, an unrecognized topic creates a **Demo / offline** outline with a question, a worked example to supply and a recall exercise. Existing workspaces retain their content. Known courses can open directly without a generation request.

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

The frontend can be hosted without Fastify. The GitHub Pages build supports these features.

- loads the Computer Architecture and Sanskrit sample workspaces
- keeps notes, drawings, progress, and tutor history in IndexedDB
- creates labeled demo workspaces locally
- answers tutor questions with the offline lesson-grounded tutor

Hash routing keeps refreshes working on a project Pages URL such as `https://begench2002.github.io/learning-lab/`.

```bash
npm run build:pages
```

The local command uses relative asset paths (`./`). The [Pages workflow](.github/workflows/deploy-pages.yml) explicitly sets `VITE_BASE_PATH=/learning-lab/` when building the frontend. A push to `main` can publish `packages/frontend/dist`.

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
