# Learning Lab

Learning Lab is a local-first interactive learning app. A learner picks a topic, opens a course roadmap, and studies in a lesson studio with notes, drawings, validated interactives, and a tutor. Progress stays in the browser. There is no account.

Two sample workspaces, **Computer Architecture** and **Sanskrit**, work without API keys. When the server has `OPENAI_API_KEY`, a new topic can be researched and generated. If live generation is unavailable, the app creates a labeled **Demo / offline** workspace instead.

The same frontend also includes independent **CSE 100** study screens: three guided labs and a C++ binary-search-tree studio. Those activities are original practice. They are not an official UC San Diego offering.

## Main screens

| Screen | Route | What you do |
| --- | --- | --- |
| Library | `#/` | Start a topic, reopen a workspace, or open CSE 100 |
| Topic setup | `#/` | Add course details, links, and files before starting |
| Roadmap | `#/workspace/:id` | See chapters, continue the next lesson, edit the path, and read sources |
| Lesson studio | `#/workspace/:id/lesson/:lessonId` | Read the lesson, use interactives, take notes, sketch, and ask the tutor |
| CSE 100 labs | `#/cse100/search`, `#/cse100/access`, `#/cse100/trees` | Solve a guided challenge, then answer a transfer check |
| C++ studio | `#/cse100/bst` | Predict a tree search, debug a pointer expression, and apply the rule to a missing key |

Hash routes keep refreshes working on GitHub Pages. Typing `CSE 100` or `UCSD CSE 100` on the library screen opens the C++ studio.

### Library and topic setup

The library lists saved workspaces with a provenance badge: sample content, live AI, or demo / offline. Optional setup fields cover university, course, professor, term, knowledge level, study time, learning objectives, links, and file attachments.

File uploads are stored in the browser. Only `text/*` files and `.md` files are read as text for the workspace. PDFs, slides, and other files are kept as attachments, but their text is not extracted.

### Sample courses and new topics

Computer Architecture and Sanskrit are authored sample courses with citations and interactives. Each has 8 lessons.

A new topic uses the backend when it is reachable:

1. Research runs through Exa when `EXA_API_KEY` is set.
2. A curriculum is generated when `OPENAI_API_KEY` is set, and citations are limited to sources that were actually retrieved.
3. If the key is missing, generation fails, or the result fails validation, the app falls back to a demo workspace.

The demo workspace is a short labeled scaffold: orient to the topic, try the interactive tools, then recall and plan. It is not a researched course on the requested subject. On GitHub Pages, or whenever `/api` is unreachable, that demo workspace is created locally.

### Lesson studio

A lesson keeps the course outline and notes on the left, the lesson in the center, and the tutor on the right. On a narrow screen the side panels open as overlays. The tutor can explain a selected passage, give a hint, or check an exercise. Without a live backend, replies stay grounded in the current lesson and its attached sources.

Lessons can include these interactives: binary converter, math graph, sorting visualizer, flashcards, multiple choice, and a drawing canvas. Specs are validated before render. Unknown types and arbitrary JavaScript are rejected.

### CSE 100 labs and C++ studio

Open **CSE 100** from the header, or **Open the labs** on the library screen.

Each lab starts with a guided challenge:

- **Search** (`#/cse100/search`): probe the middle of a hidden sorted deck, then keep the half that can still contain the target.
- **Access** (`#/cse100/access`): follow memory addresses through a scattered linked list and read a requested index.
- **Trees** (`#/cse100/trees`): choose an insertion order and try to fit seven keys in three levels.

Undo reverses one move. Reset restarts the current puzzle. Solving the challenge reveals a transfer question. Passing that check is saved on this device. A worked example, a C++ trace, and a sketchpad stay available on the same page.

The C++ studio at `#/cse100/bst` uses one eight-node tree across three steps: Learn, Code, and Apply. The browser evaluates a restricted pointer expression. It does not run native C++. **Download C++** saves `lookup.cpp` so it can be compiled locally with a C++17 compiler. The studio tutor can use an on-device model if the browser already has one, the live backend if that mode is selected, or labeled local hints otherwise.

Further design notes are in [`packages/frontend/src/cse100/README.md`](packages/frontend/src/cse100/README.md) and [`packages/frontend/src/cse100/bst/README.md`](packages/frontend/src/cse100/bst/README.md).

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

The Vite dev server proxies `/api` to Fastify. Sample courses and the CSE 100 screens still work if the backend is down.

## Production (full-stack)

```bash
npm run build
npm start
```

Fastify serves the API and the built frontend from one process. The default production URL is [http://127.0.0.1:3001](http://127.0.0.1:3001).

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Live roadmap, lesson, and tutor generation |
| `OPENAI_MODEL` | Chat model name, default `gpt-4o-mini` |
| `EXA_API_KEY` | Web research provider |
| `EXA_API_URL` | Optional Exa search endpoint override |
| `HOST` / `PORT` | Fastify bind address |

Without `OPENAI_API_KEY`, submitting a topic creates a demo workspace. Without `EXA_API_KEY`, research cannot retrieve web sources. Sample workspaces and CSE 100 remain available either way.

### Docker

```bash
docker build -t learning-lab .
docker run --rm -p 3001:3001 \
  -e OPENAI_API_KEY \
  -e EXA_API_KEY \
  learning-lab
```

### Render

[`render.yaml`](render.yaml) defines a Node web service that builds the monorepo and starts Fastify. Add `OPENAI_API_KEY` and `EXA_API_KEY` in the Render dashboard. The health check path is `/api/health`.

## GitHub Pages (static frontend)

The frontend can be hosted without Fastify. On GitHub Pages it:

- loads the Computer Architecture and Sanskrit sample workspaces
- keeps notes, drawings, progress, and tutor history in IndexedDB
- creates labeled demo workspaces locally
- answers tutor questions with the offline lesson-grounded tutor
- serves the CSE 100 labs and C++ studio

Hash routing keeps refreshes working on a project Pages URL such as `https://begench2002.github.io/learning-lab/`.

```bash
npm run build:pages
```

That script builds the frontend with `VITE_BASE_PATH=./`. The workflow in [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) builds on pushes to `main` with `VITE_BASE_PATH=/learning-lab/` and deploys `packages/frontend/dist`.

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

`package.json` and this README have described the project as MIT, but the repository does not include a `LICENSE` file.
