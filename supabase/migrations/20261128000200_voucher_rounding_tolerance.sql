begin;
set local lock_timeout = '5s';
-- Retains all original amounts. Journals continue to require exact Debe/Haber equality.
alter table public.vouchers drop constraint if exists vouchers_total_matches_components;
alter table public.vouchers add constraint vouchers_total_matches_components
  check (abs(total - (taxable + untaxed + exempt + vat + other_taxes)) <= 0.01);
comment on constraint vouchers_total_matches_components on public.vouchers is
  'Up to one cent per voucher between original total and original components; no automatic fiscal adjustment.';
commit;
