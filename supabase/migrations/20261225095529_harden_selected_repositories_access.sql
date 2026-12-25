alter table public.selected_repositories enable row level security;

revoke all privileges on table public.selected_repositories
  from public, anon, authenticated;

grant select, insert, update, delete
  on table public.selected_repositories
  to authenticated;

drop policy if exists "Users can view their selected repository"
  on public.selected_repositories;
create policy "Users can view their selected repository"
  on public.selected_repositories
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their selected repository"
  on public.selected_repositories;
create policy "Users can insert their selected repository"
  on public.selected_repositories
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their selected repository"
  on public.selected_repositories;
create policy "Users can update their selected repository"
  on public.selected_repositories
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their selected repository"
  on public.selected_repositories;
create policy "Users can delete their selected repository"
  on public.selected_repositories
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
