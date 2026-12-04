-- ClaimPilot is auto insurance only: turn the two original non-auto seed policies and claims into auto ones.
-- Idempotent (keyed on the fixed seed ids).
update policies set product = 'auto', policy_number = 'AUTO-2001', coverage_limit = 25000, deductible = 500
  where id = '10000000-0000-0000-0000-000000000002' and product <> 'auto';
update policies set product = 'auto', policy_number = 'AUTO-3001', coverage_limit = 10000, deductible = 1000
  where id = '10000000-0000-0000-0000-000000000003' and product <> 'auto';
update claims set description = 'Hit-and-run while parked overnight in Jersey City; rear quarter panel and tail light damaged.', amount_claimed = 2800
  where id = '20000000-0000-0000-0000-000000000002' and description like 'Burst pipe%';
update claims set description = 'Low-speed collision in a Manhattan garage; front bumper cracked, no injuries.', amount_claimed = 1350
  where id = '20000000-0000-0000-0000-000000000003' and description like 'ER visit%';
alter table policies drop constraint if exists policies_product_check;
alter table policies add constraint policies_product_check check (product = 'auto') not valid;
