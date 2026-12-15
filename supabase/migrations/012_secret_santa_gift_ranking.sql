-- Secret Santa: ordered gift-preference categories (additive).
-- APPLY TO PRODUCTION (Supabase project yimbusnvskaogmnavuoz).

alter table public.secret_santa_signups
  add column if not exists gift_ranking text[];

comment on column public.secret_santa_signups.gift_ranking is
  'Member-ranked gift categories (most→least wanted). Legacy rows use gift_wish only.';