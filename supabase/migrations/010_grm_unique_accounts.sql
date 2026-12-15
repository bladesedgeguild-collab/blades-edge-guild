alter table public.grm_imports
  add column if not exists unique_account_count integer;

comment on column public.grm_imports.unique_account_count is
  'Distinct player accounts from GRM alt groups at import time (active roster members in upload).';