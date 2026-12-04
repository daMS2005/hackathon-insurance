-- Demo persona used by /insured and /adjuster: Alex Morgan, policy AUTO-DEMO-001, claim CLM-1042,
-- with dashcam footage and a damage photo from the licensed library (demo-data/media/MANIFEST.md).
-- Fixed ids: re-running is a no-op.

insert into customers (id, full_name, email, phone) values
  ('00000000-0000-0000-0000-000000001042', 'Alex Morgan', 'alex.morgan@example.com', '+1 555 0142')
on conflict do nothing;

insert into policies (id, customer_id, policy_number, product, coverage_limit, deductible, premium, starts_on, ends_on) values
  ('10000000-0000-0000-0000-000000001042', '00000000-0000-0000-0000-000000001042', 'AUTO-DEMO-001', 'auto', 25000, 500, 1400, '2026-01-01', '2026-12-31')
on conflict do nothing;

insert into claims (id, policy_id, claim_number, incident_date, description, amount_claimed, status) values
  ('20000000-0000-0000-0000-000000001042', '10000000-0000-0000-0000-000000001042', 'CLM-1042', '2026-12-03',
   'Two-vehicle rear-end collision in Brooklyn, NY. No injuries, police attended. Repair estimate $4,850; police report not yet received.',
   4850, 'needs_info')
on conflict do nothing;

insert into claim_documents (id, claim_id, storage_path, kind, extracted) values
  ('30000000-0000-0000-0000-000000001042', '20000000-0000-0000-0000-000000001042',
   'demo/library/clips/rear-end-highway-striking-car.mp4', 'dashcam_video',
   '{"filename": "dashcam-front.mp4", "source": "Wikimedia Commons, public domain (see MANIFEST.md)"}'),
  ('30000000-0000-0000-0000-000000001043', '20000000-0000-0000-0000-000000001042',
   'demo/library/photos/rear-bumper-taillight-ford-focus.jpg', 'photo',
   '{"filename": "rear-damage.jpg", "source": "Wikimedia Commons (credit line in MANIFEST.md)"}')
on conflict do nothing;

insert into claim_events (id, claim_id, actor, event_type, payload) values
  ('31000000-0000-0000-0000-000000001042', '20000000-0000-0000-0000-000000001042', 'customer', 'document_added',
   '{"document_id": "30000000-0000-0000-0000-000000001042", "kind": "dashcam_video"}'),
  ('31000000-0000-0000-0000-000000001043', '20000000-0000-0000-0000-000000001042', 'customer', 'document_added',
   '{"document_id": "30000000-0000-0000-0000-000000001043", "kind": "photo"}')
on conflict do nothing;
