-include .env
export

setup:
	python3.12 -m venv .venv && .venv/bin/pip install -q -r api/requirements.txt
	cd web && npm install

# Applies every migration (all idempotent) + seed. Safe to re-run on the shared DB.
db:
	for f in db/migrations/*.sql db/seed.sql; do psql "$(DATABASE_URL)" -v ON_ERROR_STOP=1 -q -f $$f || exit 1; done

# Run once against Supabase: creates the claim-documents storage bucket.
db-supabase:
	psql "$(DATABASE_URL)" -v ON_ERROR_STOP=1 -q -f db/supabase.sql

api:
	cd api && ../.venv/bin/uvicorn main:app --reload --port 8000

web:
	cd web && npm run dev

.PHONY: setup db db-supabase api web
