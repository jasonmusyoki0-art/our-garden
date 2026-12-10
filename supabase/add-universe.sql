-- ============================================================
-- 🌌 OUR LITTLE UNIVERSE: database upgrade (v7)
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run twice.
--
-- BEFORE YOU RUN IT: change the email on the lines marked  <<< CHANGE
-- so it is EXACTLY the same as "sharedEmail" in js/config.js
-- (it is the same email you used in setup.sql).
-- ============================================================

-- 1) One flexible table that holds almost every new feature -------------
--    (love jar, bucket list, coupons, diary, points, pets, ...).
--    "coll" says which feature a row belongs to, "data" holds its details.
create table if not exists public.items (
  id uuid primary key,
  created_at timestamptz not null default now(),
  coll text not null,
  author text,
  data jsonb not null default '{}'::jsonb,
  unlock_at timestamptz
);
create index if not exists items_coll_idx on public.items (coll, created_at desc);
alter table public.items enable row level security;
drop policy if exists "only_us" on public.items;
create policy "only_us" on public.items for all to authenticated
  using ((auth.jwt() ->> 'email') = 'garden@ourlittleworld.app')          -- <<< CHANGE
  with check ((auth.jwt() ->> 'email') = 'garden@ourlittleworld.app');    -- <<< CHANGE

-- 2) Time capsules: the SERVER keeps the contents locked ------------------
--    The table has NO read rule at all, so nobody (not even a clever person
--    using browser dev-tools) can read a locked capsule. The only way to read
--    is the function below, which hides the contents until the unlock time.
create table if not exists public.capsules (
  id uuid primary key,
  created_at timestamptz not null default now(),
  author text,
  title text,
  kind text,
  unlock_at timestamptz not null,
  body jsonb not null default '{}'::jsonb
);
alter table public.capsules enable row level security;
drop policy if exists "only_us_insert" on public.capsules;
create policy "only_us_insert" on public.capsules for insert to authenticated
  with check ((auth.jwt() ->> 'email') = 'garden@ourlittleworld.app');    -- <<< CHANGE

create or replace function public.capsule_list()
returns table (id uuid, created_at timestamptz, author text, title text, kind text, unlock_at timestamptz, is_open boolean, body jsonb)
language plpgsql security definer set search_path = public as $$
begin
  if (auth.jwt() ->> 'email') is distinct from 'garden@ourlittleworld.app' then   -- <<< CHANGE
    raise exception 'not allowed';
  end if;
  return query
    select c.id, c.created_at, c.author, c.title, c.kind, c.unlock_at,
           (c.unlock_at <= now()) as is_open,
           case when c.unlock_at <= now() then c.body else null end as body
    from public.capsules c order by c.unlock_at;
end $$;

-- take a capsule back (only whoever wrote it should; the site asks first)
create or replace function public.capsule_remove(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if (auth.jwt() ->> 'email') is distinct from 'garden@ourlittleworld.app' then   -- <<< CHANGE
    raise exception 'not allowed';
  end if;
  delete from public.capsules where id = p_id;
end $$;

-- the server's own clock, so a wrong phone clock can't open a capsule early
create or replace function public.server_now()
returns timestamptz language plpgsql security definer set search_path = public as $$
begin
  if (auth.jwt() ->> 'email') is distinct from 'garden@ourlittleworld.app' then   -- <<< CHANGE
    raise exception 'not allowed';
  end if;
  return now();
end $$;

revoke all on function public.capsule_list() from public, anon;
revoke all on function public.capsule_remove(uuid) from public, anon;
revoke all on function public.server_now() from public, anon;
grant execute on function public.capsule_list() to authenticated;
grant execute on function public.capsule_remove(uuid) to authenticated;
grant execute on function public.server_now() to authenticated;
