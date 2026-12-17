-- Personalized home: interest themes, watched stocks, and theme stocks.

-- Interest themes live on the profile (theme names from the theme list). The
-- owner may update them; the app validates names and the minimum count.
alter table public.profiles
  add column interest_themes text[] not null default '{}';

grant update (interest_themes) on public.profiles to authenticated;

-- Watched stocks: one row per (user, stock), owner-only. The pair is the primary
-- key, so the same stock is stored once per user and in the order it was added.
create table public.watched_stocks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  code text not null check (code ~ '^[0-9]{6}$'),
  name text not null,
  market text not null check (market in ('KOSPI', 'KOSDAQ')),
  created_at timestamptz not null default now(),
  primary key (user_id, code)
);

alter table public.watched_stocks enable row level security;

create policy "watched_stocks_select_own" on public.watched_stocks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "watched_stocks_insert_own" on public.watched_stocks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "watched_stocks_delete_own" on public.watched_stocks
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.watched_stocks from anon, authenticated;
grant select, insert, delete on public.watched_stocks to authenticated;
grant all on public.watched_stocks to service_role;

-- Theme stocks: the representative stocks of each theme in the theme list.
-- Public read, written only by the analysis procedure through the service role.
create table public.theme_stocks (
  theme_name text not null,
  code text not null check (code ~ '^[0-9]{6}$'),
  name text not null,
  market text not null check (market in ('KOSPI', 'KOSDAQ')),
  primary key (theme_name, code)
);

create index theme_stocks_code_idx on public.theme_stocks (code);

alter table public.theme_stocks enable row level security;

create policy "theme_stocks_select_all" on public.theme_stocks
  for select to anon, authenticated using (true);

revoke all on public.theme_stocks from anon, authenticated;
grant select on public.theme_stocks to anon, authenticated;
grant all on public.theme_stocks to service_role;

-- Replaces the theme stocks of every theme in the payload in one transaction, so
-- a half-written dictionary is never visible. Themes absent from the payload are
-- left as they are.
-- payload: { "themes": [ { "name": "...", "stocks": [ { "code", "name", "market" } ] } ] }
create function public.save_theme_stocks(payload jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  theme jsonb;
  saved integer := 0;
begin
  for theme in select * from jsonb_array_elements(payload -> 'themes') loop
    delete from public.theme_stocks where theme_name = theme ->> 'name';

    insert into public.theme_stocks (theme_name, code, name, market)
    select theme ->> 'name', s ->> 'code', s ->> 'name', s ->> 'market'
    from jsonb_array_elements(theme -> 'stocks') as s;

    saved := saved + jsonb_array_length(theme -> 'stocks');
  end loop;

  return saved;
end;
$$;

revoke execute on function public.save_theme_stocks(jsonb) from public, anon, authenticated;
grant execute on function public.save_theme_stocks(jsonb) to service_role;
