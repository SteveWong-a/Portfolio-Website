-- ============================================================================
-- Connect the Stars — Supabase PostgreSQL Schema & Strict RLS Policies
-- Run this in your Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Public Visitor Constellations Table
create table if not exists public.visitor_constellations (
  id uuid primary key default gen_random_uuid(),
  client_request_id text unique,
  name text not null check (char_length(trim(name)) between 1 and 24),
  design_id text not null check (
    design_id in (
      'big-dipper', 'little-dipper', 'orionis', 'cassiopeia',
      'cygnus', 'scorpius', 'claude', 'alien', 'ufo', 'rocket',
      'cat', 'coffee', 'telescope', 'sword', 'heart', 'lyra', 'custom'
    )
  ),
  note text not null default '' check (char_length(note) <= 60),
  custom_stars jsonb check (
    custom_stars is null or (
      jsonb_typeof(custom_stars) = 'array'
      and jsonb_array_length(custom_stars) between 2 and 12
    )
  ),
  custom_edges jsonb check (
    custom_edges is null or (
      jsonb_typeof(custom_edges) = 'array'
      and jsonb_array_length(custom_edges) <= 24
    )
  ),
  custom_color text check (
    custom_color is null or custom_color in (
      '#00FFFF', '#bc8cff', '#3fb950', '#ffb86c',
      '#ff6b6b', '#58a6ff', '#f472b6', '#f0f6fc'
    )
  ),
  created_at timestamptz not null default now()
);

create index if not exists idx_visitor_constellations_created_at
  on public.visitor_constellations (created_at desc);

-- Enable strict Row-Level Security (RLS)
alter table public.visitor_constellations enable row level security;

-- Public read-only access; NO direct anon INSERT/UPDATE/DELETE
-- All writes must go through the Next.js /api/visitors route (Zod + profanity + rate-limit)
drop policy if exists "Public read visitor constellations" on public.visitor_constellations;
create policy "Public read visitor constellations"
  on public.visitor_constellations
  for select
  to anon, authenticated
  using (true);

-- 2. Rate-Limiting Table (Hashed IP, Zero Public Access)
create table if not exists public.visitor_rate_limits (
  ip_hash text primary key,
  window_start timestamptz not null default now(),
  attempt_count integer not null default 1 check (attempt_count >= 0)
);

alter table public.visitor_rate_limits enable row level security;
-- Intentionally NO policies for anon/authenticated: service_role only.

-- 3. Atomic Sliding/Fixed-Window Rate Limit Check RPC (5 requests per 10 minutes)
create or replace function public.check_visitor_rate_limit(
  p_ip_hash text,
  p_window_seconds integer default 600,
  p_max_attempts integer default 5
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_row public.visitor_rate_limits%rowtype;
  v_elapsed integer;
begin
  select * into v_row
  from public.visitor_rate_limits
  where ip_hash = p_ip_hash
  for update;

  if not found then
    insert into public.visitor_rate_limits (ip_hash, window_start, attempt_count)
    values (p_ip_hash, v_now, 1);
    return query select true, 0;
    return;
  end if;

  v_elapsed := extract(epoch from (v_now - v_row.window_start))::integer;

  if v_elapsed >= p_window_seconds then
    update public.visitor_rate_limits
    set window_start = v_now, attempt_count = 1
    where ip_hash = p_ip_hash;
    return query select true, 0;
    return;
  end if;

  if v_row.attempt_count >= p_max_attempts then
    return query select false, greatest(1, p_window_seconds - v_elapsed);
    return;
  end if;

  update public.visitor_rate_limits
  set attempt_count = attempt_count + 1
  where ip_hash = p_ip_hash;

  return query select true, 0;
end;
$$;
