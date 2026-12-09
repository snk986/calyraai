-- Multi payment provider support: add Waffo fields alongside existing Creem fields.
-- Creem columns and logic are left untouched; Waffo uses its own dedicated columns.

-- customers: Waffo customer id (nullable; only set once a Waffo order exists)
alter table public.customers
  add column if not exists waffo_customer_id text;

create unique index if not exists customers_waffo_customer_id_idx
  on public.customers (waffo_customer_id)
  where waffo_customer_id is not null;

-- subscriptions: Waffo subscription id + provider discriminator.
-- provider defaults to 'creem' so existing rows are unaffected.
alter table public.subscriptions
  add column if not exists waffo_subscription_id text,
  add column if not exists provider text not null default 'creem'
    check (provider in ('creem', 'waffo'));

create unique index if not exists subscriptions_waffo_subscription_id_idx
  on public.subscriptions (waffo_subscription_id)
  where waffo_subscription_id is not null;

-- credits_history: provider discriminator + Waffo order id for idempotency.
alter table public.credits_history
  add column if not exists provider text not null default 'creem'
    check (provider in ('creem', 'waffo')),
  add column if not exists waffo_order_id text;

create unique index if not exists credits_history_waffo_order_id_unique
  on public.credits_history (waffo_order_id)
  where waffo_order_id is not null;

-- Generalized idempotent credit grant used by non-Creem providers.
-- The existing grant_credits_once (creem_order_id based) is preserved unchanged.
create or replace function public.grant_credits_once_provider(
  p_customer_id uuid,
  p_amount integer,
  p_provider text,
  p_provider_order_id text,
  p_description text default 'Credits granted',
  p_metadata jsonb default '{}'::jsonb
)
returns json as $$
declare
  v_new_balance integer;
  v_order_id_col text;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Credit amount must be positive';
  end if;

  if p_provider is null or p_provider not in ('creem', 'waffo') then
    raise exception 'Invalid provider';
  end if;

  if p_provider_order_id is null or btrim(p_provider_order_id) = '' then
    raise exception 'Provider order id is required';
  end if;

  v_order_id_col := case
    when p_provider = 'creem' then 'creem_order_id'
    else 'waffo_order_id'
  end;

  execute format(
    'insert into public.credits_history (customer_id, amount, type, description, provider, %I, metadata)
     values ($1, $2, ''add'', $3, $4, $5, $6)',
    v_order_id_col
  )
  using p_customer_id, p_amount, p_description, p_provider, p_provider_order_id,
        coalesce(p_metadata, '{}'::jsonb);

  update public.customers
  set
    credits_balance = coalesce(credits_balance, 0) + p_amount,
    credits = coalesce(credits, 0) + p_amount,
    updated_at = now()
  where id = p_customer_id
  returning credits_balance into v_new_balance;

  return json_build_object(
    'applied', true,
    'balance', v_new_balance
  );
exception
  when unique_violation then
    select credits_balance into v_new_balance
    from public.customers
    where id = p_customer_id;

    return json_build_object(
      'applied', false,
      'balance', coalesce(v_new_balance, 0)
    );
end;
$$ language plpgsql security definer set search_path = public;

grant execute on function public.grant_credits_once_provider(uuid, integer, text, text, text, jsonb)
  to service_role;
