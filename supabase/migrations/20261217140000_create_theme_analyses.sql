-- Theme analyses: one analysis per target date (KST), written only by the
-- analysis procedure with the service role, readable by everyone.

create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  target_date date not null unique,
  period_start date not null,
  period_end date not null,
  created_at timestamptz not null default now()
);

create table public.analysis_themes (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.analyses (id) on delete cascade,
  rank integer not null,
  name text not null,
  direction text not null check (direction in ('direct', 'opposite')),
  summary text not null,
  mention_count integer not null check (mention_count > 0),
  unique (analysis_id, name)
);

create table public.analysis_articles (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.analysis_themes (id) on delete cascade,
  title text not null,
  press text not null,
  url text not null,
  published_at timestamptz not null,
  unique (theme_id, url)
);

create table public.analysis_stocks (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.analysis_themes (id) on delete cascade,
  code text not null check (code ~ '^[0-9]{6}$'),
  name text not null,
  market text not null check (market in ('KOSPI', 'KOSDAQ')),
  relevance integer not null check (relevance between 0 and 100),
  reason text not null,
  unique (theme_id, code)
);

create index analysis_themes_analysis_id_idx on public.analysis_themes (analysis_id);
create index analysis_articles_theme_id_idx on public.analysis_articles (theme_id);
create index analysis_stocks_theme_id_idx on public.analysis_stocks (theme_id);

alter table public.analyses enable row level security;
alter table public.analysis_themes enable row level security;
alter table public.analysis_articles enable row level security;
alter table public.analysis_stocks enable row level security;

-- Analysis results are not per-user data: anyone may read, nobody but the
-- service role may write.
create policy "analyses_select_all" on public.analyses
  for select to anon, authenticated using (true);
create policy "analysis_themes_select_all" on public.analysis_themes
  for select to anon, authenticated using (true);
create policy "analysis_articles_select_all" on public.analysis_articles
  for select to anon, authenticated using (true);
create policy "analysis_stocks_select_all" on public.analysis_stocks
  for select to anon, authenticated using (true);

revoke all on public.analyses, public.analysis_themes, public.analysis_articles, public.analysis_stocks
  from anon, authenticated;
grant select on public.analyses, public.analysis_themes, public.analysis_articles, public.analysis_stocks
  to anon, authenticated;
grant all on public.analyses, public.analysis_themes, public.analysis_articles, public.analysis_stocks
  to service_role;

-- Saves a whole analysis in one transaction so a half-written analysis is never
-- visible. The unique target_date makes a second analysis for the same day fail.
create function public.save_analysis(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_analysis_id uuid;
  new_theme_id uuid;
  theme jsonb;
  theme_rank integer := 0;
begin
  insert into public.analyses (target_date, period_start, period_end)
  values (
    (payload ->> 'target_date')::date,
    (payload ->> 'period_start')::date,
    (payload ->> 'period_end')::date
  )
  returning id into new_analysis_id;

  for theme in select * from jsonb_array_elements(payload -> 'themes') loop
    theme_rank := theme_rank + 1;

    insert into public.analysis_themes (analysis_id, rank, name, direction, summary, mention_count)
    values (
      new_analysis_id,
      theme_rank,
      theme ->> 'name',
      theme ->> 'direction',
      theme ->> 'summary',
      jsonb_array_length(theme -> 'articles')
    )
    returning id into new_theme_id;

    insert into public.analysis_articles (theme_id, title, press, url, published_at)
    select new_theme_id, a ->> 'title', a ->> 'press', a ->> 'url', (a ->> 'published_at')::timestamptz
    from jsonb_array_elements(theme -> 'articles') as a;

    insert into public.analysis_stocks (theme_id, code, name, market, relevance, reason)
    select new_theme_id, s ->> 'code', s ->> 'name', s ->> 'market', (s ->> 'relevance')::integer, s ->> 'reason'
    from jsonb_array_elements(theme -> 'stocks') as s;
  end loop;

  return new_analysis_id;
end;
$$;

revoke execute on function public.save_analysis(jsonb) from public, anon, authenticated;
grant execute on function public.save_analysis(jsonb) to service_role;
