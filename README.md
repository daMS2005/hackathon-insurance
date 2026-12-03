# Claims processing (hackathon)

| Path | What |
|---|---|
| `api/` | FastAPI backend (Python 3.12), talks to Postgres via `DATABASE_URL` |
| `web/` | Next.js frontend, calls the API at `NEXT_PUBLIC_API_URL` |
| `db/migrations/` | Schema, applied in filename order. Every file is idempotent |
| `db/seed.sql` | Demo customers, policies, claims (fixed ids) |
| `db/supabase.sql` | Creates the `claim-documents` storage bucket (run once) |

Database and storage are a shared hosted Supabase project.

## Setup

```bash
cp .env.example .env   # then fill in the keys (ask the team for them)
make setup             # venv + pip install, npm install
make db                # apply migrations + seed (safe to re-run)
make api               # http://localhost:8000/docs
make web               # http://localhost:3000
```

`.env` is the only secrets file: the API loads it, and `web/.env.local` is a symlink to it.
Only variables starting with `NEXT_PUBLIC_` reach the browser.
