@README.md

## Rules for agents working in this repo

- **Shared database.** Everyone hits the same Supabase DB. Never `drop`, `truncate` or reset tables. To change the schema, add a new file `db/migrations/NNN_name.sql` that is idempotent (`if not exists`, `add column if not exists`), then run `make db`. Never edit a migration that is already merged.
- **Secrets** live only in `.env` (gitignored). New key? Add it to `.env.example` with an empty value. Never commit a real key or hardcode one.
- **Stay in your lane.** Put a new API feature in its own router file (`api/<feature>.py`) and include it from `api/main.py`, instead of growing `main.py`. Append Python deps to `api/requirements.txt`.
- **Ownership:** infra session owns `db/`, `api/main.py`, `Makefile`, root config. Chat agent session owns `api/chat.py`, `docs/prism-kb/`. Phone session owns `api/voice.py`, `db/migrations/002_voice.sql`.
- **Worktrees:** `.env` is copied in by `.worktreeinclude`; if it's missing, copy it from the main checkout.
- Work on a branch and open a PR to `main`; don't push to `main` directly.
- `web/AGENTS.md`: this Next.js version differs from your training data; read its bundled docs first.
