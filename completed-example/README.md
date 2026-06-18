# Completed example — On-Call Handoff Notes

> This is a **finished reference implementation** of the app you build during the workshop.
> The repo **root** stays the starter scaffold; this folder shows one possible end-result so you
> can see where the workshop is heading (or compare against your own build).

It implements three user stories from the spec (`spec/oncall-handoff-notes.md` at the repo root):

- **F1 — Create a handoff note**
- **F2 — List all handoff notes** (newest first)
- **F6 — Import suggested notes from WorkIQ** (the agentic stretch story)

## What's inside

```
completed-example/
├── package.json              # start / test / build:client / import:workiq scripts
├── src/
│   ├── db.js                 # SQLite schema + migration (better-sqlite3)
│   ├── notes.js              # validateNoteInput, createNote, listNotes
│   ├── suggestions.js        # WorkIQ draft create/list/accept/dismiss + mock data
│   └── server.js             # Express routes: /notes, /suggestions, serves the client
├── scripts/
│   └── import-workiq.js      # `npm run import:workiq` (live via Copilot CLI, mock fallback)
├── client/                   # React + TypeScript (Vite) UI
│   └── src/                  # CreateNote, NotesList, SuggestionsInbox
└── tests/                    # Jest + supertest (16 tests)
```

## Run it

From this directory:

```powershell
npm install            # installs the API deps (builds better-sqlite3 prebuilt binary)
npm test               # 16 Jest tests should pass
npm run build:client   # installs + builds the React client into client/dist
npm start              # serves API + built client at http://localhost:3000
```

> If you only run `npm start` without building the client, the API still works and the home page
> tells you to run `npm run build:client`.

### Seed WorkIQ suggestions

```powershell
npm run import:workiq          # mock mode (offline) — writes draft suggestions to data/notes.db
$env:WORKIQ_LIVE=1; npm run import:workiq   # live mode via Copilot CLI, falls back to mock
```

Then open the app and check the **Suggested (N)** inbox to accept, edit, or dismiss them.

## API quick reference

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/notes` | List published notes, newest first (excludes drafts) |
| `POST` | `/notes` | Create a manual note (validated) |
| `GET` | `/suggestions` | List WorkIQ draft suggestions |
| `POST` | `/suggestions/:id/accept` | Promote a draft to an open note (optional edits) |
| `DELETE` | `/suggestions/:id` | Dismiss a draft |
| `GET` | `/healthz` | Health check |

## How this maps to the workshop

This is the kind of result you'd reach by the end of **Phase 4** (build the prototype) — F1, F2, and
F6 implemented with tests. Your own version will differ, and that's expected: the point of the
workshop is to drive Copilot CLI from spec → backlog → working code yourself.
