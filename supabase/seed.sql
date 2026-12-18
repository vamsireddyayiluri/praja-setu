-- =============================================================================
-- PrajaSetu — synthetic seed data
-- =============================================================================
-- Fictional data only. Do not represent these records as real Prajavani
-- submissions or real citizen documents (see OPEN_QUESTIONS_AND_ASSUMPTIONS.md
-- section 5).
--
-- Run after the migrations in supabase/migrations/ have been applied:
--   supabase db reset        (local dev, applies migrations then this file)
--   psql "$DATABASE_URL" -f supabase/seed.sql   (direct apply)
-- =============================================================================

insert into public.mandals (id, name, name_te, district, code) values
  ('11111111-1111-1111-1111-111111111111', 'Demo Mandal', 'డెమో మండలం', 'Demo District', 'DEMO-M1')
on conflict (code) do nothing;

insert into public.gram_panchayats (id, mandal_id, name, name_te, code) values
  ('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 'Demo Gram Panchayat 1', 'డెమో గ్రామ పంచాయతీ 1', 'DEMO-GP1'),
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Demo Gram Panchayat 2', 'డెమో గ్రామ పంచాయతీ 2', 'DEMO-GP2')
on conflict (code) do nothing;

insert into public.departments (id, name, name_te, code) values
  ('33333333-3333-3333-3333-333333333331', 'Panchayat Raj and Rural Development', 'పంచాయతీ రాజ్ మరియు గ్రామీణాభివృద్ధి', 'PR-RD'),
  ('33333333-3333-3333-3333-333333333332', 'Public Health and Sanitation', 'ప్రజారోగ్యం మరియు పారిశుద్ధ్యం', 'PHS')
on conflict (code) do nothing;

-- -----------------------------------------------------------------------------
-- Demo officer accounts
-- -----------------------------------------------------------------------------
-- Profiles reference auth.users(id), and PrajaSetu does not implement public
-- signup, so the Supabase Auth user must exist before its profile row can be
-- inserted. Create each demo account first (Supabase Studio -> Authentication
-- -> Add user, or the admin API), then insert its profile below using the
-- generated user id. Example using the JS admin client (service role key,
-- run from a trusted server-side script only):
--
--   const { data } = await supabaseAdmin.auth.admin.createUser({
--     email: "mpdo.demo@prajasetu.test",
--     password: "<set a strong password>",
--     email_confirm: true,
--   });
--
-- Then, with that user's id:
--
-- insert into public.profiles (id, full_name, roles, mandal_id) values
--   ('<auth-user-uuid>', 'Demo MPDO', '{mpdo}', '11111111-1111-1111-1111-111111111111');
--
-- insert into public.profiles (id, full_name, roles, department_id) values
--   ('<auth-user-uuid>', 'Demo GRO', '{departmental_gro}', '33333333-3333-3333-3333-333333333332');
--
-- insert into public.profiles (id, full_name, roles, gram_panchayat_id) values
--   ('<auth-user-uuid>', 'Demo Panchayat Secretary', '{panchayat_secretary}', '22222222-2222-2222-2222-222222222221');
--
-- insert into public.profiles (id, full_name, roles, mandal_id) values
--   ('<auth-user-uuid>', 'Demo Reviewer', '{reviewer}', '11111111-1111-1111-1111-111111111111');
--
-- Do not create fake authenticated accounts directly in this file: an
-- auth.users row cannot be created safely from plain SQL because it also
-- requires Supabase Auth's password hashing and identity bookkeeping.
