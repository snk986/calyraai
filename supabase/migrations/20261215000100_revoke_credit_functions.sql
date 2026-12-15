-- S1: Revoke credit-related security-definer functions from anon/authenticated
-- and restrict execution to the service role only.
--
-- IMPORTANT ORDERING:
--   1. Deploy the S1 code changes FIRST (all call sites now use the service-role
--      client). If you apply this migration before the code change, every
--      authenticated caller will get a permission-denied error and credit
--      freeze/unfreeze/grant will break in production.
--   2. Then apply this migration.
--
-- CONVENTION GOING FORWARD:
--   Every new security-definer function MUST be followed by an explicit
--   `revoke execute ... from public, anon, authenticated` and a
--   `grant execute ... to service_role`. Do not rely on Postgres' default
--   PUBLIC grant for security-definer functions.

-- freeze_credit / unfreeze_credit (latest 4-arg signature)
revoke execute on function public.freeze_credit(uuid, integer, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.freeze_credit(uuid, integer, text, jsonb)
  to service_role;

revoke execute on function public.unfreeze_credit(uuid, integer, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.unfreeze_credit(uuid, integer, text, jsonb)
  to service_role;

-- grant_credits_once (Creem idempotent grant)
revoke execute on function public.grant_credits_once(uuid, integer, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.grant_credits_once(uuid, integer, text, text, jsonb)
  to service_role;

-- grant_credits_once_provider (provider-aware idempotent grant)
revoke execute on function public.grant_credits_once_provider(uuid, integer, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.grant_credits_once_provider(uuid, integer, text, text, text, jsonb)
  to service_role;

-- ensure_user_customer_initialized
revoke execute on function public.ensure_user_customer_initialized(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.ensure_user_customer_initialized(uuid, text, text)
  to service_role;

-- increment_song_counter: also fix the missing search_path (was defined as
-- `security definer` with no `set search_path`, exposing it to search-path
-- hijacking).
revoke execute on function public.increment_song_counter(uuid, text)
  from public, anon, authenticated;
grant execute on function public.increment_song_counter(uuid, text)
  to service_role;

alter function public.increment_song_counter(uuid, text)
  set search_path = public;
