-- Waffo Prompt Sift content moderation: audit log + songs reconciliation fields.

-- Moderation audit log. Written by server code for every prompt scan (input)
-- and every lyrics output scan. Service role only, never auto-cleaned.
create table if not exists public.moderation_logs (
  id                 uuid primary key default gen_random_uuid(),
  created_at         timestamptz default now(),
  user_id            uuid references auth.users(id) on delete set null,
  stage              text not null check (stage in ('input', 'output')),
  endpoint           text not null,
  song_id            uuid references public.songs(id) on delete set null,
  waffo_request_id   text,
  action             text not null check (action in ('allow', 'review', 'block', 'service_degraded', 'failed')),
  reason_code        text,
  matched_categories text[] default '{}',
  prompt_hash        text,
  prompt_length      integer,
  human_review_result text,
  reviewed_at        timestamptz
);

-- Songs: fast reconciliation fields, mirroring the latest input-scan verdict.
alter table public.songs
  add column if not exists moderation_request_id text,
  add column if not exists moderation_action text
    check (moderation_action is null or moderation_action in ('allow', 'review', 'block', 'service_degraded')),
  add column if not exists moderation_reason_code text;

create index if not exists moderation_logs_user_id_idx
  on public.moderation_logs (user_id);

create index if not exists moderation_logs_created_at_idx
  on public.moderation_logs (created_at desc);

create index if not exists moderation_logs_stage_idx
  on public.moderation_logs (stage);

create index if not exists moderation_logs_song_id_idx
  on public.moderation_logs (song_id);

create index if not exists moderation_logs_waffo_request_id_idx
  on public.moderation_logs (waffo_request_id);

-- RLS: service role only. No authenticated-user access.
alter table public.moderation_logs enable row level security;

create policy "Service role can manage moderation logs"
  on public.moderation_logs for all
  using (auth.role() = 'service_role');

grant all on public.moderation_logs to service_role;
