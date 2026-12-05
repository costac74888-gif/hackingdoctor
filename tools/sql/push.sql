-- 폰 알림(웹 푸시) 구독 저장소 (해킹닥터)
-- Supabase SQL Editor에서 한 번 실행하세요.
-- 마지막 줄의 '여기에_정한_비밀문자열'을 본인이 정한 긴 문자열(32자 이상)로 바꾼 뒤 실행합니다.
-- 같은 문자열을 GitHub 저장소 Secrets 의 PUSH_SECRET 에도 넣습니다. 채팅·메일에 쓰지 마세요.

create table if not exists public.push_cfg(
  id int primary key check (id = 1),
  secret_hash text not null,
  pub text
);
create table if not exists public.push_subs(
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 600),
  p256dh text not null check (char_length(p256dh) between 20 and 200),
  auth text not null check (char_length(auth) between 8 and 100),
  created_at timestamptz not null default now()
);
alter table public.push_cfg enable row level security;
alter table public.push_subs enable row level security;
-- 정책을 만들지 않아 직접 읽기·쓰기는 모두 막히고, 아래 함수로만 접근합니다.
revoke all on public.push_cfg from anon, authenticated;
revoke all on public.push_subs from anon, authenticated;

create or replace function public.push_pubkey() returns text
language sql security definer set search_path = public as $$
  select pub from public.push_cfg where id = 1;
$$;

create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.push_subs) >= 200000 then return false; end if;
  insert into public.push_subs(endpoint, p256dh, auth) values (p_endpoint, p_p256dh, p_auth)
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;
  return true;
end $$;

create or replace function public.push_unsubscribe(p_endpoint text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from public.push_subs where endpoint = p_endpoint;
  return true;
end $$;

create or replace function public.push_ok(p_secret text) returns boolean
language sql security definer set search_path = public as $$
  select exists(select 1 from public.push_cfg where id = 1
    and secret_hash = encode(sha256(convert_to(coalesce(p_secret,''), 'UTF8')), 'hex'));
$$;

create or replace function public.push_set_pub(p_secret text, p_pub text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.push_ok(p_secret) then return false; end if;
  update public.push_cfg set pub = p_pub where id = 1;
  return true;
end $$;

create or replace function public.push_list(p_secret text)
returns table(endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.push_ok(p_secret) then return; end if;
  return query select s.endpoint, s.p256dh, s.auth from public.push_subs s;
end $$;

create or replace function public.push_prune(p_secret text, p_endpoints text[]) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.push_ok(p_secret) then return 0; end if;
  delete from public.push_subs where endpoint = any(p_endpoints);
  get diagnostics n = row_count;
  return n;
end $$;

grant execute on function public.push_pubkey() to anon, authenticated;
grant execute on function public.push_subscribe(text, text, text) to anon, authenticated;
grant execute on function public.push_unsubscribe(text) to anon, authenticated;
grant execute on function public.push_set_pub(text, text) to anon, authenticated;
grant execute on function public.push_list(text) to anon, authenticated;
grant execute on function public.push_prune(text, text[]) to anon, authenticated;
revoke execute on function public.push_ok(text) from anon, authenticated;

-- ▼ 여기만 바꾸세요 (따옴표는 그대로 두고 안의 글자만 바꿉니다)
insert into public.push_cfg(id, secret_hash)
values (1, encode(sha256(convert_to('여기에_정한_비밀문자열', 'UTF8')), 'hex'))
on conflict (id) do update set secret_hash = excluded.secret_hash, pub = null;
