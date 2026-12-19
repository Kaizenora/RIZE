-- Reviewzy v3 Seed Data (run after supabase/schema.sql)

insert into plans (code, name, price_inr, interval, outlet_limit, active, tagline, features)
values
  ('monthly', 'Monthly', 300, 'monthly', 1, true, 'Cancel whenever. Good for trying the counter for a month.', array['1 shop', 'Unlimited QR scans', 'AI drafts and replies']),
  ('yearly', 'Yearly', 3000, 'yearly', 1, true, 'Two months free. Most shops pick this after the trial.', array['1 shop', 'Unlimited QR scans', 'AI drafts and replies', 'Print card set']),
  ('yearly_multi', 'Multi-outlet', 200, 'monthly', 3, true, 'For 3 or more outlets, billed together on one invoice.', array['3 shops or more', 'Shared reply tone', 'One invoice', 'Priority support'])
on conflict (code) do update set
  name = excluded.name,
  price_inr = excluded.price_inr,
  tagline = excluded.tagline,
  features = excluded.features;

insert into businesses (
  id, slug, name, owner_name, contact_email, contact_phone, city, address,
  category, years_at_shop, google_maps_url, google_place_id, write_review_url,
  resolved_place, reply_tone, reply_language, about_business, auto_reply_mode,
  gate_mode, status, referral_code, qr_direct_to_google, is_demo
)
values (
  '11111111-1111-4111-8111-111111111111',
  'chandukaka-jewels',
  'Chandukaka Jewels',
  'Kiran Joshi',
  'kiran@chandukakajewels.in',
  '+91 98220 41763',
  'Pune',
  '1542, Laxmi Road, Shagun Chowk, Pune 411002',
  'jewellery',
  42,
  'https://maps.app.goo.gl/chandukaka-laxmi-road',
  'ChIJN1t_tDeuEmsRUsoyG83frY4',
  'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4',
  'Chandukaka Jewels',
  'friendly',
  'english',
  'Family jewellery shop on Laxmi Road since 1978. Gold, silver and temple jewellery. Hallmarked 916, exchange within 15 days with the bill. Closed on Mondays.',
  'off',
  true,
  'active',
  'KIRAN24',
  false,
  false
)
on conflict (slug) do nothing;

insert into admin_feature_flags (key, label, description, enabled)
values
  ('auto_reply_drafts', 'Auto-reply drafts', 'On for every paid shop', true),
  ('referral_programme', 'Referral programme', '24% of first payment', true),
  ('trial_extensions', 'Trial extensions', 'Two per shop, then refuse', true),
  ('ai_flag_check', 'AI flag check', 'Strict, blocks the draft', true),
  ('public_status_page', 'Public status page', 'Off, we announce by mail', false)
on conflict (key) do nothing;
