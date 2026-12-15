-- S1: Tighten credit RPC authorization so the null-role bypass is closed.
--
-- The previous check was:
--   if auth.role() <> 'service_role' and auth.uid() <> p_user_id then
--
-- With an anonymous caller, auth.role() can be NULL and auth.uid() NULL, so
-- `NULL <> 'service_role'` evaluates to NULL (not TRUE) and the raise is
-- skipped — the guard was bypassable. Using coalesce(...) and `is distinct
-- from` makes the comparison total and rejects any caller that is neither the
-- service role nor the exact matching user.
--
-- Business logic is otherwise unchanged from the latest on-disk definition
-- (supabase/migrations/20260507002000_entitlements_storage_lifecycle.sql).

drop function if exists public.freeze_credit(uuid, integer, text, jsonb);

create or replace function public.freeze_credit(
  p_user_id uuid,
  p_amount integer default 100,
  p_description text default 'Credit spend',
  p_metadata jsonb default '{}'::jsonb
)
returns json as $$
declare
  v_customer_id uuid;
  v_new_balance integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Credit amount must be positive';
  end if;

  if coalesce(auth.role(), '') <> 'service_role' and auth.uid() is distinct from p_user_id then
    raise exception 'Unauthorized credit operation';
  end if;

  update public.customers
  set
    credits_balance = credits_balance - p_amount,
    credits = greatest(coalesce(credits, credits_balance) - p_amount, 0),
    credits_used = credits_used + p_amount,
    updated_at = now()
  where user_id = p_user_id
    and credits_balance >= p_amount
  returning id, credits_balance into v_customer_id, v_new_balance;

  if found then
    insert into public.credits_history (
      customer_id,
      amount,
      type,
      description,
      metadata
    ) values (
      v_customer_id,
      p_amount,
      'subtract',
      coalesce(p_description, 'Credit spend'),
      coalesce(p_metadata, '{}'::jsonb)
    );

    return json_build_object('enough', true, 'balance', v_new_balance);
  end if;

  return json_build_object('enough', false);
end;
$$ language plpgsql security definer set search_path = public;

drop function if exists public.unfreeze_credit(uuid, integer, text, jsonb);

create or replace function public.unfreeze_credit(
  p_user_id uuid,
  p_amount integer default 100,
  p_description text default 'Credit refund',
  p_metadata jsonb default '{}'::jsonb
)
returns json as $$
declare
  v_customer_id uuid;
  v_new_balance integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Credit amount must be positive';
  end if;

  if coalesce(auth.role(), '') <> 'service_role' and auth.uid() is distinct from p_user_id then
    raise exception 'Unauthorized credit operation';
  end if;

  update public.customers
  set
    credits_balance = credits_balance + p_amount,
    credits = coalesce(credits, 0) + p_amount,
    credits_used = greatest(credits_used - p_amount, 0),
    updated_at = now()
  where user_id = p_user_id
  returning id, credits_balance into v_customer_id, v_new_balance;

  if found then
    insert into public.credits_history (
      customer_id,
      amount,
      type,
      description,
      metadata
    ) values (
      v_customer_id,
      p_amount,
      'add',
      coalesce(p_description, 'Credit refund'),
      coalesce(p_metadata, '{}'::jsonb)
    );
  end if;

  return json_build_object('balance', coalesce(v_new_balance, 0));
end;
$$ language plpgsql security definer set search_path = public;
