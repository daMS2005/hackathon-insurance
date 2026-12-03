-- Supabase-only setup (needs the storage schema, so it is not part of plain-Postgres migrations).
insert into storage.buckets (id, name, public)
values ('claim-documents', 'claim-documents', false)
on conflict do nothing;
