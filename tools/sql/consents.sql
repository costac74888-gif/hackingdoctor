-- 동의 기록: 로그인 때 이용약관·개인정보 수집·이용에 동의한 사실을 서버에 남긴다.
-- Supabase SQL Editor에 통째로 붙여 넣고 Run. 여러 번 실행해도 안전하다.
create table if not exists public.consents (
  id bigint generated always as identity primary key,
  uid uuid not null default auth.uid(),          -- 계정이 지워져도 기록은 남도록 FK 없음
  kind text not null default 'login',            -- login | push | gm 등 동의 종류
  terms_at timestamptz,                          -- 동의 당시 이용약관 문서의 수정 시각(버전)
  privacy_at timestamptz,                        -- 동의 당시 개인정보처리방침 수정 시각(버전)
  agreed_at timestamptz,                         -- 이용자가 체크한 시각(기기 기준)
  created_at timestamptz not null default now(), -- 서버 기록 시각
  ua text                                        -- 브라우저 종류(분쟁 대비, 선택)
);
alter table public.consents enable row level security;
revoke all on public.consents from anon, authenticated;
grant insert, select on public.consents to authenticated;
drop policy if exists consents_ins on public.consents;
create policy consents_ins on public.consents for insert to authenticated with check (uid = auth.uid());
drop policy if exists consents_sel on public.consents;
create policy consents_sel on public.consents for select to authenticated using (uid = auth.uid() or public.is_admin());
create index if not exists consents_uid_idx on public.consents (uid, kind, created_at desc);
