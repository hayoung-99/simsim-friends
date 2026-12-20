-- SimSim Friends 데이터베이스 스키마 (앱)
-- Supabase 대시보드 → SQL Editor 에 이 파일 전체를 붙여넣고 실행하세요.
-- 여러 번 실행해도 안전하고, 이미 만든 팀·멤버는 그대로 유지됩니다.
--
-- 앱이 쓰는 표 · 함수 · 권한 · 정리 작업이 전부 여기 있습니다. 이것만으로 앱이 돕니다.
-- 운영자용 집계 화면(어드민)의 표와 함수는 이 파일에 없습니다 — 공개 저장소 밖에서
-- 따로 관리합니다. 그 함수들은 이 파일의 표를 읽기만 하고, 이 파일은 그쪽을 부르지
-- 않습니다.

create extension if not exists "pgcrypto";

-- ────────────────────────────────────────────────────────────
-- 테이블
-- ────────────────────────────────────────────────────────────

create table if not exists public.teams (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 40),
  invite_code text not null unique,
  created_at  timestamptz not null default now()
);

-- 초대코드는 발급 후 일정 시간이 지나면 만료된다 (무차별 대입을 막기 위해)
alter table public.teams add column if not exists invite_expires_at timestamptz;
update public.teams
   set invite_expires_at = now() + interval '24 hours'
 where invite_expires_at is null;

-- 누가 나인지는 Supabase 익명 로그인이 정한다.
--
-- 예전에는 클라이언트가 만든 device_id 문자열을 그대로 믿었다. 서버가 그게 진짜인지
-- 물어볼 방법이 없어서, 남의 값을 알아내면 그 사람 행세를 할 수 있었고 값을 새로
-- 지어내면 팀 개수 제한도 무의미했다. auth.uid() 는 서버가 발급하고 서버가 검증한다.
create table if not exists public.members (
  id            uuid primary key default gen_random_uuid(),
  team_id       uuid not null references public.teams(id) on delete cascade,
  nickname      text not null check (char_length(nickname) between 1 and 20),
  character_key text not null default 'cat'
                check (character_key in ('cat', 'dog', 'panda', 'duck', 'bunny')),
  user_id       uuid not null references auth.users(id) on delete cascade,
  last_seen_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  unique (team_id, nickname)
);

-- device_id 시절에서 넘어오는 데이터베이스를 정리한다.
--
-- 옮겨 담지 않고 지운다. device_id 에 대응하는 계정이 없어서 되살릴 방법이 없기
-- 때문이다. 아직 쓰는 사람이 없을 때만 할 수 있는 일이고, 그래서 지금 한다.
alter table public.members
  add column if not exists user_id uuid references auth.users(id) on delete cascade;
delete from public.members where user_id is null;
alter table public.members alter column user_id set not null;
alter table public.members drop column if exists device_id;

-- 한 사람이 여러 팀에 속할 수 있다.
alter table public.members drop constraint if exists members_device_id_key;
drop index if exists public.members_team_device_idx;
drop index if exists public.members_device_id_idx;
create unique index if not exists members_team_user_idx on public.members (team_id, user_id);
create index if not exists members_team_id_idx on public.members (team_id);
create index if not exists members_user_id_idx on public.members (user_id);

-- 계정이 마지막으로 팀에서 나온 때.
--
-- **팀을 나가면 흔적이 통째로 사라진다.** `leave_team()` 이 `members` 줄을 지우고,
-- 마지막 사람이었으면 팀까지 지운다. 그래서 "언제 나갔나" 를 물어볼 곳이 없었다.
--
-- 그 한 가지를 알아야 하는 곳이 `cleanup_anonymous_users()` 다. 예전에는 유예 7일을
-- **계정을 만든 때**에서 쟀는데, 그러면 오래된 계정이 마지막 팀을 나가는 순간 두 번째
-- 조건이 진작에 참이라 **그날 밤 바로 지워졌다.** 유예가 하루도 없었던 셈이다.
--
-- `members` 에 `left_at` 을 더해 소프트 삭제하는 길은 택하지 않았다. 그러면 지금
-- `members` 를 세는 모든 곳(팀 인원 제한 · 팀 크기 · 활동자 집계 · 닉네임 유일성)이
-- "살아 있는 줄만" 을 따로 걸러야 하고, **한 곳만 빠뜨려도 조용히 틀린다.** 표를 따로
-- 두면 기존 질의를 하나도 건드리지 않는다.
--
-- `on delete cascade` 를 다는 이유는 계정이 지워질 때 이 줄도 함께 사라지게 하기
-- 위해서다. 안 달면 주인 없는 줄이 영영 쌓인다.
create table if not exists public.account_traces (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  last_left_at timestamptz not null default now()
);

-- 알림 화면에 쌓이는 사건 한 줄 (기획서 "알림 화면").
--
-- **team_name · subject_nickname 은 가리키지 않고 값으로 박는다.** 나간 사람의
-- members 줄은 그 자리에서 사라지고, 방 이름은 나중에 바뀔 수 있다. 이 줄은 그때
-- 무엇이 있었는지 말하는 것이라 지금의 이름으로 고쳐 쓸 것이 아니다.
--
-- **subject_user_id 에는 auth.users 외래키를 달지 않는다.** 달면 익명 계정 청소가
-- 그 계정을 지울 때 남은 사람들이 아직 못 본 줄까지 함께 사라진다. 이 열은 "내
-- 줄인가" 를 가리는 데만 쓰고, 사람에게 보이는 이름은 이미 값으로 박혀 있다.
--
-- 반대로 team_id 에는 on delete cascade 를 단다. 마지막 사람이 나가면 방과 함께
-- 사라지는 것이 맞다 — 읽을 사람이 남아 있지 않다.
--
-- next_host_* 는 방장이 나간 줄에만 찬다. 다음 방장이 누구인지는 그 순간 서버만
-- 알고, 앱에는 나가기 전 목록이 없다.
create table if not exists public.team_events (
  id                 uuid primary key default gen_random_uuid(),
  team_id            uuid not null references public.teams(id) on delete cascade,
  team_name          text not null,
  kind               text not null check (kind in ('joined','left','kicked')),
  subject_user_id    uuid,
  subject_nickname   text not null,
  next_host_user_id  uuid,
  next_host_nickname text,
  created_at         timestamptz not null default now()
);

create index if not exists team_events_team_idx
  on public.team_events (team_id, created_at desc);

-- 정책을 하나도 만들지 않는다 = anon 키로 테이블에 직접 접근 불가.
-- 모든 읽기/쓰기는 아래 security definer 함수를 통해서만 이루어진다.
alter table public.teams           enable row level security;
alter table public.members         enable row level security;
alter table public.account_traces  enable row level security;
alter table public.team_events     enable row level security;

-- ────────────────────────────────────────────────────────────
-- 공통
-- ────────────────────────────────────────────────────────────

/** 한 사람이 동시에 속할 수 있는 팀 수 */
create or replace function public.max_teams_per_user()
returns int language sql immutable as $$ select 3 $$;

-- 기기 단위로 세던 시절의 이름
drop function if exists public.max_teams_per_device();

/** 팀 하나에 들어갈 수 있는 사람 수 */
create or replace function public.max_members_per_team()
returns int language sql immutable as $$ select 5 $$;

/** 초대코드가 살아있는 시간. 지나면 그 코드로는 아무도 못 들어온다. */
create or replace function public.invite_ttl()
returns interval language sql immutable as $$ select interval '24 hours' $$;

-- 초대코드: 혼동하기 쉬운 0/O/1/I 를 뺀 32자에서 8자리
--
-- random() 을 쓰지 않는다. 세션마다 시드되는 예측 가능한 PRNG 라서, 남이 맞히면 안 되는
-- 값을 만드는 데 쓸 것이 아니다. pgcrypto 는 맨 위에서 이미 켜 뒀다.
--
-- 8자리인 이유는 이 코드가 팀에 들어오는 유일한 문이고 시도 횟수를 세는 곳이 없기
-- 때문이다. 6자리(30비트)는 초당 1000번 두드리면 몇 시간이면 뚫린다. 24시간 만료는
-- 두드릴 수 있는 창을 줄일 뿐 속도를 줄이지 못한다. 8자리면 40비트가 되어 같은 속도로
-- 수십 년이 걸린다.
--
-- 알파벳이 32자, 즉 2의 거듭제곱이라 바이트를 5비트로 잘라 써도 특정 글자가 더 자주
-- 나오지 않는다. (32가 아니었다면 나머지 연산에서 편향이 생긴다)
--
-- search_path 에 extensions 를 함께 적는 이유: gen_random_bytes 는 pgcrypto 함수인데
-- Supabase 는 확장을 public 이 아니라 extensions 스키마에 두는 구성이 많다. 이 함수를
-- 부르는 create_team·refresh_invite 는 `set search_path = public` 이라, 여기서 다시
-- 잡아 주지 않으면 "함수가 없다"로 넘어진다. 없는 스키마를 적어 두는 것은 무해하다.
create or replace function public.gen_invite_code()
returns text
language plpgsql
set search_path = public, extensions
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes    constant bytea := gen_random_bytes(8);
  code text := '';
begin
  for i in 0..7 loop
    code := code || substr(alphabet, 1 + (get_byte(bytes, i) & 31), 1);
  end loop;
  return code;
end;
$$;

create or replace function public.team_json(p_team public.teams)
returns json language sql immutable as $$
  select json_build_object(
    'id', p_team.id,
    'name', p_team.name,
    'inviteCode', p_team.invite_code,
    'inviteExpiresAt', p_team.invite_expires_at
  );
$$;

create or replace function public.member_json(p_member public.members)
returns json language sql immutable as $$
  select json_build_object(
    'id', p_member.id,
    'nickname', p_member.nickname,
    'characterKey', p_member.character_key,
    'joinedAt', p_member.created_at
  );
$$;

/** 팀 하나에 대한 내 소속 정보 + 그 팀의 전체 멤버 */
create or replace function public.membership_json(p_team public.teams, p_member public.members)
returns json language sql stable as $$
  select json_build_object(
    'team', public.team_json(p_team),
    'member', public.member_json(p_member),
    'members', coalesce(
      (select json_agg(public.member_json(o) order by o.created_at)
         from public.members o where o.team_id = p_team.id),
      '[]'::json
    )
  );
$$;

-- 시그니처가 바뀐 예전 함수들을 정리한다.
--
-- create or replace 로는 인자를 없앨 수 없다 — 이름이 같아도 인자가 다르면 새 함수가
-- 하나 더 생길 뿐이라, device_id 를 받던 옛 함수가 그대로 살아남는다. 그러면 그쪽으로
-- 부르는 것만으로 이번 변경이 통째로 우회된다. 반드시 지우고 다시 만든다.
drop function if exists public.get_my_team(text);
drop function if exists public.set_character(text, text);
drop function if exists public.leave_team(text);

drop function if exists public.create_team(text, text, text, text);
drop function if exists public.join_team(text, text, text, text);
drop function if exists public.get_my_teams(text);
drop function if exists public.set_character(text, uuid, text);
drop function if exists public.set_nickname(text, uuid, text);
drop function if exists public.rename_team(text, uuid, text);
drop function if exists public.refresh_invite(text, uuid);
drop function if exists public.leave_team(text, uuid);

-- ────────────────────────────────────────────────────────────
-- 지워진 계정으로 들어오는 요청
-- ────────────────────────────────────────────────────────────
--
-- `cleanup_anonymous_users()` 가 지운 계정의 JWT 는 **서명이 그대로 유효하다.** 계정이
-- 사라져도 이미 발급된 토큰은 만료 전까지(최대 한 시간) 서버를 통과하고, `auth.uid()`
-- 는 이제 없는 UUID 를 돌려준다.
--
-- 그 상태로 `members` 에 줄을 넣으려 하면 `user_id` 외래키에 걸려 넘어지는데, 사람에게는
-- **이유를 알 수 없는 오류**로 보인다. 그래서 넣기 전에 미리 보고 열쇠로 바꾼다.
-- 앱은 그 열쇠를 받으면 세션을 버리고 다시 로그인한 뒤 한 번 다시 시도한다
-- (`services/session-recovery.ts`).
--
-- **외래키 오류를 통째로 잡아 이 열쇠로 바꾸지 않는 이유가 있다.** `members` 에는
-- `team_id` 외래키도 걸려 있어서, 팀이 그 사이 지워진 경우까지 "세션이 죽었다"로
-- 읽히게 된다. 그러면 앱이 멀쩡한 세션을 버리고 **그 사람의 팀 소속을 통째로 잃는다.**
-- 무엇이 없는지 정확히 짚어야 한다.
create or replace function public.account_exists(p_user uuid)
returns boolean
language sql
security definer
stable
set search_path = public, auth
as $$ select exists (select 1 from auth.users where id = p_user) $$;

-- ────────────────────────────────────────────────────────────
-- RPC: 팀 만들기
-- ────────────────────────────────────────────────────────────

create or replace function public.create_team(
  p_name          text,
  p_nickname      text,
  p_character_key text default 'cat'
) returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user   uuid := auth.uid();
  v_code   text;
  v_team   public.teams;
  v_member public.members;
  v_try    int := 0;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;
  if not account_exists(v_user) then raise exception 'SESSION_EXPIRED'; end if;
  if coalesce(trim(p_nickname), '') = '' then raise exception 'NICKNAME_REQUIRED'; end if;

  if (select count(*) from members where user_id = v_user) >= max_teams_per_user() then
    raise exception 'TEAM_LIMIT_REACHED';
  end if;

  loop
    v_try := v_try + 1;
    v_code := gen_invite_code();
    exit when not exists (select 1 from teams where invite_code = v_code);
    if v_try > 20 then raise exception 'CODE_GENERATION_FAILED'; end if;
  end loop;

  -- 이름은 앱이 채워 보낸다 (사용자의 말로 "이름없음 1" 처럼). 여기 남은 값은
  -- 그 기능이 없던 옛 앱이 빈 이름을 보낼 때를 위한 안전망이라, 어느 나라 말도
  -- 아닌 것으로 둔다. 예전에는 이 자리에 한국어가 박혀 있어서, 일본어를 쓰는
  -- 사람이 이름 없이 만들면 한국어 이름이 나왔다.
  insert into teams (name, invite_code, invite_expires_at)
  values (coalesce(nullif(trim(p_name), ''), 'simsim-friends'), v_code, now() + invite_ttl())
  returning * into v_team;

  insert into members (team_id, nickname, character_key, user_id)
  values (v_team.id, trim(p_nickname), coalesce(p_character_key, 'cat'), v_user)
  returning * into v_member;

  return membership_json(v_team, v_member);
end;
$$;

-- ────────────────────────────────────────────────────────────
-- RPC: 초대코드로 참여
-- ────────────────────────────────────────────────────────────

create or replace function public.join_team(
  p_invite_code   text,
  p_nickname      text,
  p_character_key text default 'cat'
) returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user     uuid := auth.uid();
  v_team     public.teams;
  v_member   public.members;
  v_nickname text := trim(p_nickname);
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;
  if not account_exists(v_user) then raise exception 'SESSION_EXPIRED'; end if;
  if coalesce(v_nickname, '') = '' then raise exception 'NICKNAME_REQUIRED'; end if;

  select * into v_team from teams where invite_code = upper(trim(p_invite_code));
  if not found then raise exception 'INVALID_INVITE_CODE'; end if;

  if v_team.invite_expires_at is null or v_team.invite_expires_at <= now() then
    raise exception 'INVITE_EXPIRED';
  end if;

  -- 같은 팀 안에 같은 닉네임이 이미 있는데 내가 아니면 거절
  if exists (
    select 1 from members
    where team_id = v_team.id and nickname = v_nickname and user_id <> v_user
  ) then
    raise exception 'NICKNAME_TAKEN';
  end if;

  select * into v_member from members where team_id = v_team.id and user_id = v_user;

  if found then
    -- 이미 들어와 있는 팀이면 닉네임·캐릭터만 새로 맞춘다
    update members
       set nickname = v_nickname,
           character_key = coalesce(p_character_key, character_key)
     where id = v_member.id
    returning * into v_member;
  else
    if (select count(*) from members where user_id = v_user) >= max_teams_per_user() then
      raise exception 'TEAM_LIMIT_REACHED';
    end if;

    if (select count(*) from members where team_id = v_team.id) >= max_members_per_team() then
      raise exception 'TEAM_FULL';
    end if;

    insert into members (team_id, nickname, character_key, user_id)
    values (v_team.id, v_nickname, coalesce(p_character_key, 'cat'), v_user)
    returning * into v_member;

    -- 새 members 줄이 생기는 갈래에서만 남긴다. 위 update 갈래(재참여·닉네임 변경)에서
    -- 남기면 닉네임을 고칠 때마다 "들어왔어요" 가 뜬다 (기획서 "알림 화면").
    insert into team_events (team_id, team_name, kind, subject_user_id, subject_nickname)
    values (v_team.id, v_team.name, 'joined', v_user, v_member.nickname);
  end if;

  return membership_json(v_team, v_member);
end;
$$;

-- ────────────────────────────────────────────────────────────
-- RPC: 내가 속한 팀 전부 (앱 시작 시 복귀용)
-- ────────────────────────────────────────────────────────────

create or replace function public.get_my_teams()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user   uuid := auth.uid();
  v_result json;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  -- 읽기 함수인데 쓰기를 한 줄 한다. 앱이 얼마나 쓰이는지 재는 유일한 흔적이라
  -- 남겨 둔다 (지금은 읽는 곳이 없지만 어드민이 생기면 여기가 그 자리다).
  update members set last_seen_at = now() where user_id = v_user;

  select coalesce(json_agg(entry order by joined), '[]'::json)
  into v_result
  from (
    select membership_json(t, m) as entry, m.created_at as joined
      from members m
      join teams t on t.id = m.team_id
     where m.user_id = v_user
  ) s;

  return v_result;
end;
$$;

-- ────────────────────────────────────────────────────────────
-- RPC: 캐릭터 변경 / 팀 나가기
-- ────────────────────────────────────────────────────────────

create or replace function public.set_character(
  p_team_id       uuid,
  p_character_key text
) returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user   uuid := auth.uid();
  v_member public.members;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  update members set character_key = p_character_key
   where user_id = v_user and team_id = p_team_id
  returning * into v_member;

  if not found then raise exception 'NOT_A_MEMBER'; end if;
  return member_json(v_member);
end;
$$;

/** 이 팀에서 쓰는 내 닉네임을 바꾼다 */
create or replace function public.set_nickname(
  p_team_id   uuid,
  p_nickname  text
) returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user   uuid := auth.uid();
  v_member public.members;
  v_name   text := trim(p_nickname);
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;
  if coalesce(v_name, '') = '' then raise exception 'NICKNAME_REQUIRED'; end if;

  if exists (
    select 1 from members
    where team_id = p_team_id and nickname = v_name and user_id <> v_user
  ) then
    raise exception 'NICKNAME_TAKEN';
  end if;

  update members set nickname = v_name
   where user_id = v_user and team_id = p_team_id
  returning * into v_member;

  if not found then raise exception 'NOT_A_MEMBER'; end if;
  return member_json(v_member);
end;
$$;

/** 팀 이름을 바꾼다. 그 팀 멤버면 누구나 바꿀 수 있다. */
create or replace function public.rename_team(
  p_team_id   uuid,
  p_name      text
) returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_team public.teams;
  v_name text := trim(p_name);
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  if not exists (
    select 1 from members where team_id = p_team_id and user_id = v_user
  ) then
    raise exception 'NOT_A_MEMBER';
  end if;
  if coalesce(v_name, '') = '' then raise exception 'TEAM_NAME_REQUIRED'; end if;

  update teams set name = v_name where id = p_team_id returning * into v_team;
  return team_json(v_team);
end;
$$;

/**
 * 초대코드를 새로 발급한다. 예전 코드는 그 즉시 못 쓰게 된다.
 * 그 팀 멤버만 부를 수 있다.
 */
create or replace function public.refresh_invite(p_team_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_team public.teams;
  v_code text;
  v_try  int := 0;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  if not exists (
    select 1 from members where team_id = p_team_id and user_id = v_user
  ) then
    raise exception 'NOT_A_MEMBER';
  end if;

  loop
    v_try := v_try + 1;
    v_code := gen_invite_code();
    exit when not exists (select 1 from teams where invite_code = v_code);
    if v_try > 20 then raise exception 'CODE_GENERATION_FAILED'; end if;
  end loop;

  update teams
     set invite_code = v_code,
         invite_expires_at = now() + invite_ttl()
   where id = p_team_id
  returning * into v_team;

  return team_json(v_team);
end;
$$;

/**
 * 방장 계승은 여기서만 일어난다 — 내보내기는 방장만 할 수 있고 자기 자신은 대상이
 * 아니라(`CANNOT_KICK_SELF`) 자리가 넘어갈 일이 없다 (기획서 "알림 화면"). 그래서
 * 지우기 **전에** "내가 방장이었나" 를 재고, 지운 **뒤에** 다음 사람을 찾는다.
 */
create or replace function public.leave_team(p_team_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user     uuid := auth.uid();
  v_member   public.members;
  v_team     public.teams;
  v_was_host boolean;
  v_next     public.members;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  select * into v_member from members where user_id = v_user and team_id = p_team_id;
  if not found then return; end if;                     -- 지금 동작을 바꾸지 않는다
  select * into v_team from teams where id = p_team_id;

  v_was_host := (v_member.id = (select id from members
                                 where team_id = p_team_id
                                 order by created_at asc limit 1));

  delete from members where id = v_member.id;

  if v_was_host then
    select * into v_next from members
     where team_id = p_team_id order by created_at asc limit 1;
  end if;

  -- v_next 가 없으면(마지막 사람이 나간 경우) next_host_* 는 null 이고, 뒤이어 팀이
  -- 지워지면서 이 줄도 cascade 로 함께 사라진다.
  insert into team_events (team_id, team_name, kind,
                           subject_user_id, subject_nickname,
                           next_host_user_id, next_host_nickname)
  values (p_team_id, v_team.name, 'left',
          v_user, v_member.nickname,
          v_next.user_id, v_next.nickname);

  /*
   * 나온 시각을 남긴다. 이 줄이 없으면 `cleanup_anonymous_users()` 가 유예를 잴
   * 곳이 없어, 오래된 계정이 나가는 순간 그날 밤 바로 지워진다.
   *
   * 나갈 때마다 덮어쓴다. 여러 팀에 속한 사람이 그중 하나만 나가도 갱신되지만,
   * `members` 에 다른 줄이 남아 있으면 청소 대상이 아니라 아무 영향이 없다. 결국
   * **마지막 팀을 나가는 순간의 값**이 판단에 쓰인다.
   */
  insert into account_traces (user_id, last_left_at)
  values (v_user, now())
  on conflict (user_id) do update set last_left_at = excluded.last_left_at;

  -- 마지막 사람이 나갔으면 빈 팀은 남겨둘 이유가 없다.
  -- (초대코드도 함께 사라져 다시 쓸 수 없게 된다)
  --
  -- **순서가 중요하다.** 위 team_events insert 보다 먼저 팀을 지우면 team_id
  -- 외래키에 걸려 넘어진다 — 반드시 이 자리에 온다.
  if not exists (select 1 from members where team_id = p_team_id) then
    delete from teams where id = p_team_id;
  end if;
end;
$$;

/**
 * 방장이 멤버 하나를 내보낸다. 방장은 칸이 아니라 순서다 — 그 방에 가장 먼저
 * 들어온(=아직 남아 있는 것 중 가장 오래된) 멤버가 방장이다 (기획서 "방장과 강퇴").
 *
 * 코드 재발급을 같은 함수 안에서 한다. 둘로 나누면 사이에서 끊길 때 문만 열린
 * 채로 남는다 — 내보낸 사람이 알던 코드로 다시 들어올 수 있게 된다.
 *
 * `leave_team()` 과 똑같이 `account_traces` 에 나간 시각을 남긴다. 빠뜨리면
 * 내보내진 계정이 그날 밤 청소에 바로 지워져, 돌아올 사람에게 줄 유예가 없어진다.
 */
create or replace function public.kick_member(
  p_team_id   uuid,
  p_member_id uuid
) returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user   uuid := auth.uid();
  v_host   public.members;
  v_target public.members;
  v_team   public.teams;
  v_code   text;
  v_try    int := 0;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  select * into v_host from members where team_id = p_team_id and user_id = v_user;
  if not found then raise exception 'NOT_A_MEMBER'; end if;

  if v_host.id <> (
    select id from members where team_id = p_team_id order by created_at asc limit 1
  ) then
    raise exception 'NOT_THE_HOST';
  end if;

  select * into v_target from members where id = p_member_id and team_id = p_team_id;
  if not found then raise exception 'MEMBER_NOT_FOUND'; end if;
  if v_target.user_id = v_user then raise exception 'CANNOT_KICK_SELF'; end if;

  delete from members where id = v_target.id;

  insert into account_traces (user_id, last_left_at)
  values (v_target.user_id, now())
  on conflict (user_id) do update set last_left_at = excluded.last_left_at;

  -- 주인공은 **내보내진 사람**이다 — 방장이 한 일이라고 그대로 적는다(기획서
  -- "알림 화면"). 방장 계승은 여기서 일어나지 않는다 — 자기 자신은 내보낼 수 없어
  -- (`CANNOT_KICK_SELF`) 방장 자리가 넘어갈 일이 없다.
  insert into team_events (team_id, team_name, kind, subject_user_id, subject_nickname)
  values (p_team_id, (select name from teams where id = p_team_id), 'kicked',
          v_target.user_id, v_target.nickname);

  loop
    v_try := v_try + 1;
    v_code := gen_invite_code();
    exit when not exists (select 1 from teams where invite_code = v_code);
    if v_try > 20 then raise exception 'CODE_GENERATION_FAILED'; end if;
  end loop;

  update teams
     set invite_code = v_code,
         invite_expires_at = now() + invite_ttl()
   where id = p_team_id
  returning * into v_team;

  return team_json(v_team);
end;
$$;

-- ────────────────────────────────────────────────────────────
-- RPC: 알림 화면이 볼 사건들
-- ────────────────────────────────────────────────────────────
--
-- 거르는 자리를 화면에 두지 않는다 — 화면에서 거르면 "받아 오기는 다 받아 온 것"
-- 이 된다. 넷을 여기서 한 번에 가른다: 내가 지금 멤버인 방만 · 내 members.created_at
-- 보다 나중 줄만 · 내가 주인공인 줄은 빼고 · 최근 7일만.
create or replace function public.get_my_events()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user   uuid := auth.uid();
  v_result json;
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;

  select coalesce(json_agg(entry order by at desc), '[]'::json)
    into v_result
    from (
      select json_build_object(
               'id',        e.id,
               'teamId',    e.team_id,
               'teamName',  e.team_name,
               'kind',      e.kind,
               'nickname',  e.subject_nickname,
               -- 다음 방장이 나일 때만 이름을 내보낸다.
               -- 남에게는 null 이라 평소의 "나갔어요" 가 된다.
               'newHostNickname', case when e.next_host_user_id = v_user
                                       then e.next_host_nickname end,
               'at',        e.created_at
             ) as entry,
             e.created_at as at
        from team_events e
        join members m on m.team_id = e.team_id and m.user_id = v_user
       where e.created_at > m.created_at
         and e.subject_user_id is distinct from v_user
         and e.created_at > now() - interval '7 days'
    ) s;

  return v_result;
end;
$$;

-- ────────────────────────────────────────────────────────────
-- 오래된 알림 줄 지우기
-- ────────────────────────────────────────────────────────────
--
-- `grant` 하지 않는다. 앱이 부를 일이 없고, 예약된 작업은 함수 주인 권한으로 돈다
-- (`cleanup_anonymous_users` 와 같은 판단이다).
create or replace function public.cleanup_team_events(
  p_keep interval default interval '7 days'
) returns int
language plpgsql
security definer
set search_path = public
as $$
declare v_deleted int;
begin
  delete from team_events where created_at < now() - p_keep;
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- 예전에 남아 있던 빈 팀 정리 (아무도 없는 팀은 되살릴 방법이 없다)
delete from public.teams t
 where not exists (select 1 from public.members m where m.team_id = t.id);

-- ────────────────────────────────────────────────────────────
-- 안 쓰는 익명 계정 정리
-- ────────────────────────────────────────────────────────────
--
-- 익명 계정은 앱을 설치할 때마다, 그리고 세션을 잃을 때마다 하나씩 늘어난다.
-- 대부분은 팀에 들어가지 않고 버려지는 것들이라 그냥 두면 계속 쌓인다.
--
-- 지우는 기준이 중요하다. members.user_id 가 `on delete cascade` 라서, 아직 쓰는
-- 사람을 잘못 지우면 그 사람의 팀 소속까지 함께 사라진다. 그래서 두 겹으로 막는다.
--
--   1) 어느 팀에도 속하지 않은 계정만  → 쓰는 사람은 반드시 members 에 줄이 있다
--   2) 마지막으로 팀에서 나온 지 유예기간이 지난 계정만
--      (팀에 한 번도 들어간 적이 없으면 계정을 만든 때부터 잰다)
--
-- 1번만으로도 데이터를 잃지는 않지만(팀이 없으면 잃을 것도 없다), 2번이 없으면
-- 가입과 팀 생성 사이의 짧은 틈에 걸려 "팀 만들기"가 이유 없이 실패할 수 있다.
--
-- **2번을 나온 때에서 재는 이유.** 예전에는 계정을 만든 때에서만 쟀다. 그러면 오래된
-- 계정이 마지막 팀을 나가는 순간 두 번째 조건은 진작에 참이라 **유예 없이 그날 밤
-- 바로 지워졌다.** 나가자마자 지우는 것과 다르지 않았던 셈이다. 데이터를 잃지는
-- 않지만(나갈 때 members 줄이 이미 사라졌다) 돌아올 사람에게 줄 여유가 없었다.
-- 그 시각을 `account_traces` 가 들고 있다 — `leave_team()` 이 남긴다.
--
-- 없는 사람에게는 `greatest(created_at, last_sign_in_at)` 으로 되돌아간다. 계정을
-- 만든 때보다 뒤로 미루기만 하는 값이라, 실수로 일찍 지우는 쪽으로는 기울지 않는다.
--
-- **소급 적용되지 않는다.** 이 표는 오늘부터 쌓이므로, 이미 나가 있는 계정들은
-- 여전히 만든 때로 판정되어 다음 청소에 지워진다. 새 기준은 앞으로 나가는 사람부터다.
create or replace function public.cleanup_anonymous_users(
  p_grace interval default interval '7 days'
) returns int
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_deleted int;
begin
  delete from auth.users u
   where u.is_anonymous
     and not exists (select 1 from public.members m where m.user_id = u.id)
     and coalesce(
           (select t.last_left_at from public.account_traces t where t.user_id = u.id),
           greatest(u.created_at, coalesce(u.last_sign_in_at, u.created_at))
         ) < now() - p_grace;

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- 하루 한 번, 한국 시간으로 새벽 3시(UTC 18시)에 돌린다.
--
-- 이 앱 규모에서는 쌓이는 속도가 느려 더 자주 돌 이유가 없고, 반대로 주 단위로 미루면
-- 그만큼 안 쓰는 계정이 MAU 에 잡힌 채 남는다. 지우는 일 자체는 인덱스를 탄 삭제
-- 한 번이라 사람이 쓰는 시간에 돌아도 상관없지만, 굳이 한가한 때로 잡았다.
-- 예약을 거는 일은 이 파일 맨 끝에 있다. pg_cron 은 프로젝트마다 켜져 있기도 없기도
-- 한데, 그걸 여기서 건드리다 넘어지면 뒤에 오는 실시간 정책과 권한이 통째로 안 만들어진다.
-- 잠그는 일이 먼저고, 청소는 나중이다.

-- ────────────────────────────────────────────────────────────
-- 실시간 채널: 팀원만 자기 팀 채널에 붙는다
-- ────────────────────────────────────────────────────────────
--
-- 예전에는 public 채널이었다. 서버가 접근을 전혀 심사하지 않아서, 팀 UUID 만 알면
-- 누구나 붙어 "누가 콕 찔렀다"를 엿듣고 가짜 신호까지 넣을 수 있었다. 팀에서 빼도
-- 계속 들렸다 — public 채널에는 "나가기"라는 개념 자체가 없다.
--
-- 이 정책이 그 문을 닫는다. 심사는 JWT 를 보고 하므로, 익명 로그인으로 auth.uid()
-- 가 생긴 지금에서야 쓸 수 있게 됐다.
--
-- 판단을 security definer 함수에 맡기는 이유가 중요하다. 정책은 **접속하는 사람의
-- 권한으로** 평가된다. 그런데 members 는 RLS 가 켜져 있고 정책이 하나도 없어서(맨 위
-- 참고), 정책 안에서 members 를 직접 조회하면 언제나 0행이 나온다. 그러면 팀원까지
-- 포함해 아무도 못 붙는다. security definer 로 한 겹 감싸야 그 벽을 넘어 읽는다.
--
-- 토픽을 uuid 로 캐스팅하지 않고 문자열로 맞춰 보는 것도 일부러다. 이 정책은 team:
-- 으로 시작하지 않는 토픽에도 걸리는데, 거기서 캐스팅하면 판단 대신 오류가 난다.
create or replace function public.can_join_topic(p_topic text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.members m
    where m.user_id = auth.uid()
      and p_topic = 'team:' || m.team_id::text
  );
$$;

drop policy if exists "team members read own channel"  on realtime.messages;
drop policy if exists "team members write own channel" on realtime.messages;

create policy "team members read own channel"
on realtime.messages for select to authenticated
using (public.can_join_topic(realtime.topic()));

create policy "team members write own channel"
on realtime.messages for insert to authenticated
with check (public.can_join_topic(realtime.topic()));

-- ────────────────────────────────────────────────────────────
-- 흔적 남기기 (얼마나 쓰이는지 재는 유일한 근거)
-- ────────────────────────────────────────────────────────────
--
-- `get_my_teams()` 도 `last_seen_at` 을 갱신하지만 그건 앱을 켤 때와 다시 붙을 때뿐이다.
-- **이 앱은 컴퓨터를 켜 두는 동안 계속 떠 있는 앱이라**, 껐다 켜지 않는 사람은 며칠이고
-- 갱신되지 않는다. 그러면 가장 오래 쓰는 사람이 가장 활동 없어 보이는, 방향이 거꾸로인
-- 오차가 생긴다. 그래서 앱이 **30분마다** 이 함수를 부른다
-- (`apps/desktop/src/main/session.ts` 의 `TOUCH_INTERVAL_MS`).
--
-- **그 주기와 어드민의 측정 창은 1:2 로 묶인 짝이다.** 어드민이 "지금 켜 둔 사람"을
-- 최근 1시간으로 세므로 주기가 그 절반이어야 켜 둔 사람의 흔적이 반드시 창 안에
-- 하나는 들어온다. 창과 같은 간격으로 남기면 경계에 걸린 사람이 셀 때마다 들락날락한다.
-- 한쪽만 고치면 숫자가 조용히 틀어지니 반드시 함께 본다.
create or replace function public.touch_member()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'NOT_SIGNED_IN'; end if;
  update members set last_seen_at = now() where user_id = v_user;
end;
$$;

-- ────────────────────────────────────────────────────────────
-- 랜딩 방문자 카운터 (TODAY · TOTAL)
-- ────────────────────────────────────────────────────────────
--
-- 랜딩 머리줄의 숫자다. 앱과는 아무 상관이 없고, 이 파일에서 **유일하게 로그인 없이
-- (anon) 부를 수 있는 함수**다. 부르는 쪽은 브라우저가 아니라 랜딩의 서버 라우트
-- (`apps/web/app/api/visits/route.ts`)다.
--
-- 세는 단위는 **페이지가 열린 횟수**다. 사람이 아니다. 그래서 남기는 것도 날짜별
-- 숫자 하나뿐이고, 누가 왔는지 알아볼 만한 것(IP · 브라우저 · 계정)은 아무것도 없다.
--
-- **부풀리는 것은 일부러 막지 않는다** (기획서 "새 랜딩의 방문자 카운터").
-- anon 키는 앱에 실려 있어 누구나 이 함수를 직접 부를 수 있다. 숫자가 늘 뿐 다른
-- 것은 아무것도 열리지 않는다 — 읽어 갈 수 있는 것도 이 두 숫자뿐이다.
--
-- "오늘" 은 한국 시간으로 자른다. 카운터 하나를 모두가 함께 보므로 영어 페이지에서도
-- 같은 기준이다.
create table if not exists public.landing_visits (
  day  date primary key,
  hits bigint not null default 0
);

-- 맨 위의 표들과 같다 — 정책이 없으니 직접 읽기·쓰기는 막히고 아래 함수로만 지난다
alter table public.landing_visits enable row level security;

create or replace function public.landing_visit()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day   date := (now() at time zone 'Asia/Seoul')::date;
  v_today bigint;
begin
  -- 같은 날 동시에 몰려와도 한 줄을 두고 다투지 않게 한 문장으로 올린다
  insert into landing_visits (day, hits) values (v_day, 1)
  on conflict (day) do update set hits = landing_visits.hits + 1
  returning hits into v_today;

  return json_build_object(
    'today', v_today,
    'total', (select coalesce(sum(hits), 0) from landing_visits)
  );
end;
$$;

-- ────────────────────────────────────────────────────────────
-- 로그인한 사람이 호출할 수 있는 함수 목록
-- ────────────────────────────────────────────────────────────
--
-- 먼저 전부 회수하는 이유: PostgreSQL 은 함수를 만들 때 EXECUTE 를 PUBLIC 에
-- 자동으로 준다. 그래서 "grant 를 안 했으니 안 열렸다"는 착각이 성립하지 않는다.
-- 예전 스키마는 gen_invite_code 하나만 회수해 두고 나머지는 grant 줄에 기대고
-- 있었는데, 그 줄들은 사실 전부 있으나 마나였다.
--
-- anon 에게는 이제 아무것도 주지 않는다. 로그인하지 않고 할 수 있는 일이 없다.
-- **예외는 하나 — 랜딩 방문자 카운터(`landing_visit`)** 다. 앱이 아니라 랜딩 서버가
-- 부르고, 할 수 있는 일은 숫자 하나를 올리고 읽는 것뿐이다 (위 "랜딩 방문자 카운터").
--
-- authenticated 도 **먼저 회수하고 아래 목록만 다시 준다.** Supabase 는 프로젝트에 따라
-- public 스키마의 새 함수에 anon · authenticated 실행 권한을 기본으로 붙인다. 그런
-- 프로젝트에 이 파일을 붙여넣으면 grant 하지 않은 함수(cleanup_anonymous_users ·
-- cleanup_team_events · account_exists · gen_invite_code)까지 로그인한 사람 — 곧 앱을
-- 켠 모든 익명 계정 — 에게 열린다. 운영 프로젝트는 2026-12 에 확인했을 때 이미 닫혀
-- 있었지만(has_function_privilege 가 전부 false), 그건 그 프로젝트의 사정이지 이
-- 파일이 보장한 것이 아니었다. RLS 정책이 부르는 함수는 can_join_topic 하나이고 아래에서
-- 따로 다시 준다.
revoke all on all functions in schema public from public, anon, authenticated;

grant execute on function public.create_team(text, text, text)  to authenticated;
grant execute on function public.join_team(text, text, text)    to authenticated;
grant execute on function public.get_my_teams()                 to authenticated;
grant execute on function public.get_my_events()                to authenticated;
grant execute on function public.set_character(uuid, text)      to authenticated;
grant execute on function public.leave_team(uuid)               to authenticated;
grant execute on function public.refresh_invite(uuid)           to authenticated;
grant execute on function public.kick_member(uuid, uuid)        to authenticated;
grant execute on function public.set_nickname(uuid, text)       to authenticated;
grant execute on function public.rename_team(uuid, text)        to authenticated;
grant execute on function public.invite_ttl()                   to authenticated;
grant execute on function public.max_teams_per_user()           to authenticated;
grant execute on function public.max_members_per_team()         to authenticated;
grant execute on function public.touch_member()                 to authenticated;

-- 로그인 없이 부르는 유일한 함수 (위 "랜딩 방문자 카운터")
grant execute on function public.landing_visit()                to anon;

-- account_exists 는 **일부러 주지 않는다.** 위 함수들이 자기 안에서 부르는 것이고,
-- 그 호출은 security definer 권한으로 도므로 grant 가 필요 없다. 열어 두면 남의 계정
-- UUID 를 넣어 "그 계정이 있나"를 물어볼 수 있게 되는데, 알려 줄 이유가 없는 것이다.

-- 실시간 정책이 접속자 권한으로 부르는 함수라 여기 있어야 한다. 빠뜨리면 정책이
-- 함수를 실행하지 못해 팀원까지 전부 채널에서 막힌다.
-- (알려 주는 것은 "내가 그 팀 멤버인가" 하나뿐이고, 그건 본인이 이미 아는 사실이다)
grant execute on function public.can_join_topic(text)           to authenticated;

-- cleanup_anonymous_users · cleanup_team_events 는 일부러 이 목록에 없다. 지우는
-- 함수라 앱이 부를 일이 없고, 위 일괄 회수에 걸려 아무 역할도 실행할 수 없다. 예약된
-- 작업은 이 함수들의 주인 권한으로 돌기 때문에 그것만으로 충분하다.
-- (빠진 줄이 아니다 — 넣지 마세요)

-- ────────────────────────────────────────────────────────────
-- 예약된 정리 작업 (맨 마지막)
-- ────────────────────────────────────────────────────────────
--
-- 여기가 파일의 끝인 것은 일부러다. pg_cron 은 프로젝트마다 켜져 있기도 없기도 하고,
-- 켜는 데 실패하면 그 자리에서 스크립트가 멈춘다. 앞쪽에 뒀다가는 잠금 정책과 권한이
-- 통째로 안 걸린 채 "실행됨"으로 끝나 버린다 — 조용히 열려 있는 상태가 제일 나쁘다.
--
-- 그래서 실패해도 나머지를 이미 다 끝낸 뒤이고, 예외를 삼켜 안내만 남긴다.
--
-- **예약 작업 이름을 `buddling-` 에서 `simsim-friends-` 로 옮긴다.** "새 이름을 하나 더
-- 거는 것" 이 아니라 **이름 옮기기**다 — 옛 이름을 먼저 걷어내지 않으면 옛 작업과
-- 새 작업이 둘 다 남아 같은 정리가 하루에 두 번 돈다. 이름을 두 번 바꿨으므로
-- 걷어낼 옛 이름도 두 세대다.
do $$
declare
  v_stale text;
begin
  begin
    execute 'create extension if not exists pg_cron';
  exception when others then
    raise notice '[simsim-friends] pg_cron 을 켜지 못해 자동 정리를 걸지 않았습니다 (%). 대시보드 Database → Extensions 에서 켠 뒤 이 파일을 다시 실행하세요. 나머지 설정은 모두 적용됐습니다.', sqlerrm;
    return;
  end;

  -- 1) 옛 이름을 세대별로 걷어낸다. 새 이름도 함께 걷어낸다 —
  --    이 파일은 여러 번 실행해도 안전해야 한다.
  foreach v_stale in array array[
    'tap-tap-cleanup-anonymous',
    'buddling-cleanup-anonymous',
    'buddling-cleanup-team-events',
    'simsim-friends-cleanup-anonymous',
    'simsim-friends-cleanup-team-events'
  ] loop
    if exists (select 1 from cron.job where jobname = v_stale) then
      perform cron.unschedule(v_stale);
    end if;
  end loop;

  -- 2) 새 이름으로 다시 건다. 도는 SQL 과 시각(하루 한 번, 한국 시간 새벽 3시 =
  --    UTC 18시)은 그대로다 — 바뀌는 것은 이름뿐이다.
  perform cron.schedule(
    'simsim-friends-cleanup-anonymous',
    '0 18 * * *',
    $cron$select public.cleanup_anonymous_users()$cron$
  );
  perform cron.schedule(
    'simsim-friends-cleanup-team-events',
    '0 18 * * *',
    $cron$select public.cleanup_team_events()$cron$
  );

  raise notice '[simsim-friends] 익명 계정·알림 자동 정리를 매일 UTC 18시에 걸었습니다.';
end;
$$;
