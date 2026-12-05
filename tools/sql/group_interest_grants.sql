-- 집단분쟁 참여 의사 저장이 오류 42501(권한 없음)로 막힐 때 한 번 실행합니다.
-- 로그인한 사용자(authenticated)가 자기 참여 의사만 넣고·보고·지울 수 있게 권한을 줍니다.
grant usage on schema public to anon, authenticated;
grant select, insert, delete on public.group_interest to authenticated;
grant execute on function public.gm_counts() to anon, authenticated;

-- 규칙(정책)이 없거나 달라졌을 수 있어 다시 만듭니다.
alter table public.group_interest enable row level security;
drop policy if exists gi_insert on public.group_interest;
create policy gi_insert on public.group_interest for insert to authenticated
  with check (user_id = auth.uid()
    and (select count(*) from public.group_interest g where g.user_id = auth.uid()) < 30);
drop policy if exists gi_select_own on public.group_interest;
create policy gi_select_own on public.group_interest for select to authenticated
  using (user_id = auth.uid());
drop policy if exists gi_delete_own on public.group_interest;
create policy gi_delete_own on public.group_interest for delete to authenticated
  using (user_id = auth.uid());
