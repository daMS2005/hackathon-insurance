-- Demo data with fixed ids so re-running is a no-op.

insert into customers (id, full_name, email, phone) values
  ('00000000-0000-0000-0000-000000000001', 'Ana Torres',   'ana@example.com',   '+1 555 0101'),
  ('00000000-0000-0000-0000-000000000002', 'Ben Okafor',   'ben@example.com',   '+1 555 0102'),
  ('00000000-0000-0000-0000-000000000003', 'Chloe Martin', 'chloe@example.com', '+1 555 0103')
on conflict do nothing;

insert into policies (id, customer_id, policy_number, product, coverage_limit, deductible, premium, starts_on, ends_on) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'AUTO-1001',   'auto',   50000,  500, 1200, '2026-01-01', '2026-12-31'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'AUTO-2001',   'auto',   25000,  500, 1800, '2026-03-01', '2027-02-28'),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', 'AUTO-3001',   'auto',   10000, 1000, 3600, '2026-01-01', '2026-12-31')
on conflict do nothing;

insert into claims (id, policy_id, claim_number, incident_date, description, amount_claimed, amount_approved, status, fraud_score) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'CLM-0001', '2026-11-12',
   'Rear-ended at a red light; bumper and tail light damaged.', 2400, null, 'submitted', null),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'CLM-0002', '2026-10-28',
   'Hit-and-run while parked overnight in Jersey City; rear quarter panel and tail light damaged.', 2800, null, 'under_review', 0.12),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'CLM-0003', '2026-09-15',
   'Low-speed collision in a Manhattan garage; front bumper cracked, no injuries.', 1350, 1100, 'approved', 0.03)
on conflict do nothing;

insert into claim_events (claim_id, actor, event_type, payload)
select '20000000-0000-0000-0000-000000000003', 'adjuster', 'status_change', '{"from": "under_review", "to": "approved"}'
where not exists (select 1 from claim_events where claim_id = '20000000-0000-0000-0000-000000000003');
