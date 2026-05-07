# Career Day Software Engineering Demo

This is a small full-stack teaching app with three demos:

1. CRUD: create, read, update, and delete school staff records.
2. External APIs: search Spotify through a backend API.
3. AI: upload a photo and ask OpenAI to identify what is in it.

## Tech Stack

- React + TypeScript frontend
- Tailwind CSS for frontend styling
- Express + TypeScript backend
- pnpm workspaces
- Shared `@career-day/shared` package for Zod schemas and TypeScript types
- Zod request validation on the client and server
- SQLite storage through Node's built-in `node:sqlite`

## Workspace Layout

- `client`: React app
- `server`: Express API
- `packages/shared`: common schemas and inferred types used by both apps

## Setup

Use Node.js `22.5.0` or newer. The backend uses Node's built-in SQLite module.

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Open the frontend at `http://localhost:5173`.

The backend runs at `http://localhost:4000`.

Swagger API docs are available at `http://localhost:4000/api/docs`.
The raw OpenAPI JSON is available at `http://localhost:4000/api/openapi.json`.

## API Keys

The app still runs without API keys. The Spotify and AI pages show helpful demo-mode messages until keys are added.

For Spotify:

1. Create an app in the Spotify Developer Dashboard.
2. Copy the client ID and client secret into `.env`.

For OpenAI:

1. Create an API key.
2. Copy it into `.env` as `OPENAI_API_KEY`.

Restart `pnpm dev` after changing `.env`.
