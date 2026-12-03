-- Real, licensed evidence for demo claim CLM-0001 (provenance: demo-data/media/MANIFEST.md).
-- Files live in the claim-documents bucket under demo/. Fixed ids: re-running is a no-op.

insert into claim_documents (id, claim_id, storage_path, kind, extracted) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
   'demo/CLM-0001/taillight-broken-red-car.jpg', 'photo',
   '{"license": "CC BY 2.0", "attribution": "Shixart1985 via Wikimedia Commons"}'),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001',
   'demo/CLM-0001/lane-change-cut-in-rear-end-urban.mp4', 'dashcam_video',
   '{"license": "Public domain (Wikimedia Commons)", "attribution": "via Wikimedia Commons"}')
on conflict do nothing;

insert into claim_events (id, claim_id, actor, event_type, payload) values
  ('31000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'customer', 'document_added',
   '{"document_id": "30000000-0000-0000-0000-000000000001", "kind": "photo"}'),
  ('31000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'customer', 'document_added',
   '{"document_id": "30000000-0000-0000-0000-000000000002", "kind": "dashcam_video"}')
on conflict do nothing;
