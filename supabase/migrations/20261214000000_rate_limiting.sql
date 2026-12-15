-- Per-user rate limiting for generation endpoints.
-- Fixed-window counters stored in Supabase so limits survive serverless restarts.

create table if not exists public.rate_limit_events (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  endpoint text not null,
  window_kind text not null check (window_kind in ('minute', 'day')),
  window_start timestamptz not null,
  count integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint rate_limit_events_unique_window
    unique (user_id, endpoint, window_kind, window_start)
);

create index if not exists rate_limit_events_user_endpoint_idx
  on public.rate_limit_events(user_id, endpoint, window_start);

alter table public.rate_limit_events enable row level security;

drop policy if exists "Service role can manage rate limit events"
  on public.rate_limit_events;
create policy "Service role can manage rate limit events"
  on public.rate_limit_events for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

revoke all on public.rate_limit_events from authenticated;

create or replace function public.check_and_increment_rate_limit(
  p_user_id uuid,
  p_endpoint text,
  p_minute_window timestamptz,
  p_day_window timestamptz,
  p_minute_limit integer,
  p_day_limit integer
)
returns json as $$
declare
  v_minute_count integer;
  v_day_count integer;
begin
  if p_minute_limit is null or p_minute_limit <= 0 then
    raise exception 'minute limit must be positive';
  end if;
  if p_day_limit is null or p_day_limit <= 0 then
    raise exception 'day limit must be positive';
  end if;

  select count into v_minute_count
  from public.rate_limit_events
  where user_id = p_user_id
    and endpoint = p_endpoint
    and window_kind = 'minute'
    and window_start = p_minute_window;

  if v_minute_count >= p_minute_limit then
    return json_build_object('allowed', false, 'limit_type', 'minute');
  end if;

  select count into v_day_count
  from public.rate_limit_events
  where user_id = p_user_id
    and endpoint = p_endpoint
    and window_kind = 'day'
    and window_start = p_day_window;

  if v_day_count >= p_day_limit then
    return json_build_object('allowed', false, 'limit_type', 'day');
  end if;

  insert into public.rate_limit_events
    (user_id, endpoint, window_kind, window_start, count)
  values (p_user_id, p_endpoint, 'minute', p_minute_window, 1)
  on conflict (user_id, endpoint, window_kind, window_start)
  do update set
    count = public.rate_limit_events.count + 1,
    updated_at = now();

  insert into public.rate_limit_events
    (user_id, endpoint, window_kind, window_start, count)
  values (p_user_id, p_endpoint, 'day', p_day_window, 1)
  on conflict (user_id, endpoint, window_kind, window_start)
  do update set
    count = public.rate_limit_events.count + 1,
    updated_at = now();

  return json_build_object('allowed', true);
end;
$$ language plpgsql security definer set search_path = public;

grant execute on function public.check_and_increment_rate_limit(
  uuid, text, timestamptz, timestamptz, integer, integer
) to service_role;
