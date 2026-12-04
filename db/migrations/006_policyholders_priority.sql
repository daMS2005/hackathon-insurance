-- Synthetic auto policyholders on every plan (basic / standard / premium) and a claim priority.
-- All people are fictional. Fixed ids: re-running is a no-op.

alter table claims add column if not exists priority text not null default 'normal';
update claims set priority = 'high' where claim_number = 'CLM-1042' and priority = 'normal';

insert into customers (id, full_name, email, phone) values
  ('00000000-0000-0000-0000-000000006001', 'Priya Shah',      'priya.shah@example.com',      '+1 555 0161'),
  ('00000000-0000-0000-0000-000000006002', 'Marcus Chen',     'marcus.chen@example.com',     '+1 555 0162'),
  ('00000000-0000-0000-0000-000000006003', 'Kevin Zhao',      'kevin.zhao@example.com',      '+1 555 0163'),
  ('00000000-0000-0000-0000-000000006004', 'Cynthia Reeves',  'cynthia.reeves@example.com',  '+1 555 0164'),
  ('00000000-0000-0000-0000-000000006005', 'Diego Alvarez',   'diego.alvarez@example.com',   '+1 555 0165'),
  ('00000000-0000-0000-0000-000000006006', 'Hannah Okoye',    'hannah.okoye@example.com',    '+1 555 0166')
on conflict do nothing;

-- basic: $10,000 limit / $1,000 deductible / $900; standard: $25,000 / $500 / $1,400; premium: $50,000 / $250 / $2,100
insert into policies (id, customer_id, policy_number, product, coverage_limit, deductible, premium, starts_on, ends_on) values
  ('10000000-0000-0000-0000-000000006001', '00000000-0000-0000-0000-000000006001', 'AUTO-PS6001', 'auto', 50000,  250, 2100, '2026-02-01', '2027-01-31'),
  ('10000000-0000-0000-0000-000000006002', '00000000-0000-0000-0000-000000006002', 'AUTO-MC6002', 'auto', 25000,  500, 1400, '2026-01-15', '2027-01-14'),
  ('10000000-0000-0000-0000-000000006003', '00000000-0000-0000-0000-000000006003', 'AUTO-KZ6003', 'auto', 10000, 1000,  900, '2026-03-01', '2027-02-28'),
  ('10000000-0000-0000-0000-000000006004', '00000000-0000-0000-0000-000000006004', 'AUTO-CR6004', 'auto', 25000,  500, 1400, '2026-05-10', '2027-05-09'),
  ('10000000-0000-0000-0000-000000006005', '00000000-0000-0000-0000-000000006005', 'AUTO-DA6005', 'auto', 50000,  250, 2100, '2026-06-01', '2027-05-31'),
  ('10000000-0000-0000-0000-000000006006', '00000000-0000-0000-0000-000000006006', 'AUTO-HO6006', 'auto', 10000, 1000,  900, '2026-08-20', '2027-08-19')
on conflict do nothing;

insert into claims (id, policy_id, claim_number, incident_date, description, amount_claimed, status, priority) values
  ('20000000-0000-0000-0000-000000006001', '10000000-0000-0000-0000-000000006001', 'CLM-6001', '2026-11-28',
   'Side-swiped on the BQE while merging; driver-side doors and mirror damaged. No injuries.', 6200, 'under_review', 'normal'),
  ('20000000-0000-0000-0000-000000006002', '10000000-0000-0000-0000-000000006002', 'CLM-6002', '2026-11-30',
   'Rear-ended at a stop sign in Queens. Estimate $4,850 proposed at $3,200 by the shop; insured disputes the calculation.', 4850, 'needs_info', 'high'),
  ('20000000-0000-0000-0000-000000006003', '10000000-0000-0000-0000-000000006003', 'CLM-6003', '2026-12-01',
   'Front-end damage while making a paid food delivery. Possible Section C3 delivery exclusion; needs adjuster review.', 3900, 'under_review', 'high'),
  ('20000000-0000-0000-0000-000000006004', '10000000-0000-0000-0000-000000006004', 'CLM-6004', '2026-12-02',
   'Hit a pole avoiding a cyclist; airbags deployed, passenger reports neck pain. Injury: route to human claims specialist.', 14800, 'submitted', 'urgent'),
  ('20000000-0000-0000-0000-000000006005', '10000000-0000-0000-0000-000000006005', 'CLM-6005', '2026-11-20',
   'Parking-lot scrape on rear bumper; photos and estimate received.', 1150, 'approved', 'low')
on conflict do nothing;
