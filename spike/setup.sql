-- Spike, part 1 setup. Paste into the Supabase SQL editor of a new free project and run once.

create table public.round_results (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  class_code text not null check (char_length(class_code) between 1 and 24),
  item_id text not null check (char_length(item_id) between 1 and 8),
  part smallint not null check (part in (1, 2)),
  was_wrong boolean not null,
  user_said_ok boolean not null
);

alter table public.round_results enable row level security;
grant insert, select on public.round_results to anon;

create policy "anon can insert" on public.round_results
  for insert to anon with check (true);

-- The spike needs this so tab A hears the insert. It also lets any visitor read
-- every raw row. The spike prints how many rows anon can read so the cost is seen.
create policy "anon can read" on public.round_results
  for select to anon using (true);

alter publication supabase_realtime add table public.round_results;

-- Class totals without raw rows. If the app polls this, the read policy above can be dropped.
create function public.class_totals(code text)
returns table (part smallint, item_id text, was_wrong boolean, user_said_ok boolean, n bigint)
language sql stable security definer set search_path = ''
as $$
  select r.part, r.item_id, r.was_wrong, r.user_said_ok, count(*)
  from public.round_results r
  where r.class_code = code
  group by 1, 2, 3, 4
$$;

revoke execute on function public.class_totals(text) from public;
grant execute on function public.class_totals(text) to anon;
