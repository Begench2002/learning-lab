# Learning Lab architecture

Learning Lab is a local-first learning application with a small server for research and AI. The browser owns workspaces, notes, drawings, progress, and tutor history. The server owns API credentials and never requires an account.

## Packages

| Package | Role |
| --- | --- |
| `packages/frontend` | React, Vite, Tailwind, KaTeX, SVG/Canvas interactives, IndexedDB |
| `packages/backend` | Fastify API and production static hosting |
| `packages/shared` | Types, Zod schemas, research utilities, sample workspaces |

The frontend is kept free of server secrets so it can later be packaged with Tauri. Persistence already lives in IndexedDB rather than a remote user database.

GitHub Pages hosts only the static frontend. Hash routing avoids refresh 404s on a subpath such as `/learning-lab/`. If `/api` is unreachable, the client creates demo workspaces and answers tutor questions locally. Full-stack hosts run Fastify, which serves the same frontend and keeps `OPENAI_API_KEY` and `EXA_API_KEY` on the server.

## Runtime modules

### Frontend

- **Home dashboard** collects a topic, optional personalization, files, and links.
- **Learning roadmap** shows chapters, lessons, sources, and local curriculum editing.
- **Three-panel workspace** keeps navigation and notes on the left, lesson content in the center, and the tutor on the right.
- **Local storage service** (`src/storage/db.ts`) persists workspaces, progress, notes, drawings, flashcard mastery, tutor threads, uploads, and theme preferences.

### Backend

- `GET /api/health` and `GET /api/status` report whether live AI and search are configured.
- `POST /api/learn` researches a topic and returns a validated workspace.
- `POST /api/research` runs the research pipeline alone.
- `POST /api/tutor` answers with lesson context.

In production the same Fastify process serves `packages/frontend/dist`.

### AI provider service

`AiProvider` is a small interface with an OpenAI chat-completions implementation. If no key is present, the unavailable provider forces demo generation and the offline tutor.

### Search provider service

`SearchProvider` is the swappable research interface. Exa is the primary implementation and calls `https://api.exa.ai/search` with highlights and extracted text.

### Learning engine

The learning engine:

1. Turns the request into targeted search queries.
2. Retrieves and ranks educational sources.
3. Generates a curriculum grounded in those sources when OpenAI is available.
4. Falls back to a labeled demo workspace when keys are missing or generation fails validation.
5. Orchestrates tutor replies with the current lesson, selection, and learner activity.

### Research engine

The research pipeline:

1. Generates educational queries, preferring `.edu` and official materials.
2. Retrieves results through the search provider.
3. Scores authority for academic, official, and textbook sources.
4. Deduplicates by canonical URL and merges passages.
5. Cross-references claims and flags insufficient or conflicting evidence.
6. Returns only retrieved or learner-supplied sources. Citations are never invented.

### Interactive component registry

Lessons reference interactive components by id. Each spec is validated with Zod before render. Supported types:

1. Binary number converter
2. Adjustable mathematical graph
3. Step-by-step sorting visualizer
4. Language-learning flashcards
5. Multiple-choice exercises
6. Freehand drawing canvas

Unknown types and arbitrary JavaScript are rejected. Graphs evaluate a fixed set of named expressions rather than executing generated code.

## Provenance

Every workspace carries a provenance badge:

- **Sample content** — authored offline workspaces with real citations
- **Live AI** — generated with configured OpenAI and Exa services
- **Demo / offline** — local starter curriculum created when live services are unavailable

## Data flow

```text
Home input
  -> POST /api/learn
    -> SearchProvider (Exa or empty)
    -> Research ranking / dedup / evidence flags
    -> AiProvider (OpenAI or demo fallback)
    -> Zod workspace validation
  -> IndexedDB
  -> Roadmap and lesson workspace
```

Tutor questions send the current lesson text, selected passage, sources, and recent activity. Offline replies quote the lesson and list attached sources. Live replies may cite only source ids that were actually retrieved.

## Desktop path

Because the UI talks to `/api` and stores learner state in IndexedDB, a later Tauri shell can host the same frontend and either bundle the Fastify server or point at a local sidecar.
