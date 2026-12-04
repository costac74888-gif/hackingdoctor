-- 해킹닥터: 모임방 신고·계정 삭제 (구글 플레이 사용자 콘텐츠 정책 대응)
-- Supabase SQL Editor에서 한 번 실행하세요. 여러 번 실행해도 안전합니다.

-- 1) 글 신고 기록
create table if not exists public.post_reports(
  id bigint generated always as identity primary key,
  post_id text not null,
  reporter uuid default auth.uid() references auth.users(id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (post_id, reporter)
);
alter table public.post_reports enable row level security;
drop policy if exists pr_admin_select on public.post_reports;
create policy pr_admin_select on public.post_reports for select to authenticated using (public.is_admin());
drop policy if exists pr_admin_delete on public.post_reports;
create policy pr_admin_delete on public.post_reports for delete to authenticated using (public.is_admin());
-- 신고 입력은 아래 함수로만 가능 (직접 insert 정책 없음)

-- 2) 글 신고 함수: 같은 글을 서로 다른 3명이 신고하면 자동으로 숨김 처리 (운영자가 검토 후 복구 가능)
create or replace function public.report_post(p_post text, p_reason text)
returns text language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then return 'login'; end if;
  if not exists (select 1 from public.posts where id::text = p_post) then return 'none'; end if;
  begin
    insert into public.post_reports(post_id, reporter, reason) values (p_post, auth.uid(), left(p_reason,40));
  exception when unique_violation then
    return 'dup';
  end;
  select count(*) into n from public.post_reports where post_id = p_post;
  if n >= 3 then update public.posts set hidden = true where id::text = p_post; end if;
  return 'ok';
end $$;
revoke all on function public.report_post(text,text) from public;
grant execute on function public.report_post(text,text) to authenticated;

-- 3) 내 계정 삭제 함수: 내가 쓴 글·참여 의사·신고 기록과 로그인 계정을 모두 지웁니다.
create or replace function public.delete_my_account()
returns boolean language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return false; end if;
  begin delete from public.posts where user_id = uid; exception when undefined_column or undefined_table then null; end;
  begin delete from public.group_interest where user_id = uid; exception when undefined_column or undefined_table then null; end;
  begin delete from public.reports where user_id = uid; exception when undefined_column or undefined_table then null; end;
  begin update public.post_reports set reporter = null where reporter = uid; exception when undefined_table then null; end;  -- 신고 기록은 익명으로 남겨 운영 검토를 유지
  delete from auth.users where id = uid;
  return true;
end $$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- [패치 1] 이미 위 내용을 실행한 경우: 계정 삭제 시 신고 기록이 함께 지워지지 않도록 변경
alter table public.post_reports alter column reporter drop not null;
alter table public.post_reports drop constraint if exists post_reports_reporter_fkey;
alter table public.post_reports add constraint post_reports_reporter_fkey foreign key (reporter) references auth.users(id) on delete set null;

-- [패치 2] 관리자 화면에서 신고 기록을 읽을 수 있도록 표 권한 부여 (RLS 정책은 운영자에게만 허용)
grant select, delete on public.post_reports to authenticated;
