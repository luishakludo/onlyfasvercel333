-- In Priv: contas de usuario (login por @usuario + senha).
-- Rode no SQL Editor do Supabase, em 3 partes (separadas pelos marcadores PARTE).

-- ===================== PARTE 1: tabelas =====================
create extension if not exists pgcrypto;

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  password_hash text not null,
  email text,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.account_sessions (
  token_hash text primary key,
  account_id uuid not null references public.accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '90 days')
);

create index if not exists account_sessions_account_idx on public.account_sessions(account_id);

alter table public.accounts enable row level security;
alter table public.account_sessions enable row level security;
revoke all on public.accounts from anon, authenticated, public;
revoke all on public.account_sessions from anon, authenticated, public;

alter table public.payments add column if not exists account_id uuid references public.accounts(id) on delete set null;
create index if not exists payments_account_id_idx on public.payments(account_id);

-- ===================== PARTE 2: cadastro e login =====================
create or replace function public.inpriv_resolve_account(p_token text)
returns uuid
language sql
stable
security definer
set search_path = public
as $fn$
  select s.account_id
  from public.account_sessions s
  where s.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
    and s.expires_at > now()
  limit 1
$fn$;

create or replace function public.inpriv_signup(p_username text, p_password text, p_email text default null)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_username text := lower(regexp_replace(coalesce(trim(p_username), ''), '^@', ''));
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_id uuid;
  v_token text;
begin
  if v_username !~ '^[a-z0-9_.]{3,20}$' then
    return json_build_object('error', 'invalid_username');
  end if;
  if length(coalesce(p_password, '')) < 8 or length(p_password) > 72 then
    return json_build_object('error', 'invalid_password');
  end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return json_build_object('error', 'invalid_email');
  end if;
  if exists (select 1 from public.accounts where username = v_username) then
    return json_build_object('error', 'username_taken');
  end if;

  insert into public.accounts (username, password_hash, email)
  values (v_username, crypt(p_password, gen_salt('bf', 10)), v_email)
  returning id into v_id;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.account_sessions (token_hash, account_id)
  values (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), v_id);

  return json_build_object('token', v_token, 'username', v_username);
exception when unique_violation then
  return json_build_object('error', 'username_taken');
end
$fn$;

create or replace function public.inpriv_login(p_username text, p_password text)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_username text := lower(regexp_replace(coalesce(trim(p_username), ''), '^@', ''));
  v_acc public.accounts;
  v_token text;
begin
  select * into v_acc from public.accounts where username = v_username;

  if not found then
    perform crypt(coalesce(p_password, ''), gen_salt('bf', 10));
    return json_build_object('error', 'invalid_credentials');
  end if;

  if v_acc.locked_until is not null and v_acc.locked_until > now() then
    return json_build_object('error', 'locked');
  end if;

  if v_acc.password_hash <> crypt(coalesce(p_password, ''), v_acc.password_hash) then
    update public.accounts
    set failed_attempts = case when failed_attempts + 1 >= 5 then 0 else failed_attempts + 1 end,
        locked_until = case when failed_attempts + 1 >= 5 then now() + interval '10 minutes' else locked_until end
    where id = v_acc.id;
    return json_build_object('error', 'invalid_credentials');
  end if;

  update public.accounts set failed_attempts = 0, locked_until = null where id = v_acc.id;
  delete from public.account_sessions where account_id = v_acc.id and expires_at < now();

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.account_sessions (token_hash, account_id)
  values (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), v_acc.id);

  return json_build_object('token', v_token, 'username', v_acc.username);
end
$fn$;

-- ===================== PARTE 3: perfil, compras e permissoes =====================
create or replace function public.inpriv_me(p_token text)
returns json
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_id uuid := public.inpriv_resolve_account(p_token);
begin
  if v_id is null then
    return null;
  end if;
  return (
    select json_build_object('id', a.id, 'username', a.username, 'email', a.email, 'createdAt', a.created_at)
    from public.accounts a
    where a.id = v_id
  );
end
$fn$;

create or replace function public.inpriv_logout(p_token text)
returns void
language sql
security definer
set search_path = public
as $fn$
  delete from public.account_sessions
  where token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
$fn$;

create or replace function public.inpriv_set_email(p_token text, p_email text)
returns json
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_id uuid := public.inpriv_resolve_account(p_token);
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
begin
  if v_id is null then
    return json_build_object('error', 'invalid_session');
  end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return json_build_object('error', 'invalid_email');
  end if;
  update public.accounts set email = v_email where id = v_id;
  return json_build_object('email', v_email);
end
$fn$;

create or replace function public.inpriv_purchases(p_token text)
returns json
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_id uuid := public.inpriv_resolve_account(p_token);
begin
  if v_id is null then
    return null;
  end if;
  return coalesce((
    select json_agg(t order by t."createdAt" desc)
    from (
      select p.id,
             p.amount,
             p.status,
             p.method,
             p.gateway,
             p.plan_name as "planName",
             p.bumps,
             p.transaction_id as "transactionId",
             p.created_at as "createdAt",
             p.paid_at as "paidAt",
             m.name as "creatorName",
             m.handle as "creatorHandle",
             m.avatar_url as "creatorAvatar"
      from public.payments p
      left join public.models m on m.id = p.model_id
      where p.account_id = v_id
      order by p.created_at desc
      limit 100
    ) t
  ), '[]'::json);
end
$fn$;

grant execute on function public.inpriv_resolve_account(text) to anon, authenticated;
grant execute on function public.inpriv_signup(text, text, text) to anon, authenticated;
grant execute on function public.inpriv_login(text, text) to anon, authenticated;
grant execute on function public.inpriv_me(text) to anon, authenticated;
grant execute on function public.inpriv_logout(text) to anon, authenticated;
grant execute on function public.inpriv_set_email(text, text) to anon, authenticated;
grant execute on function public.inpriv_purchases(text) to anon, authenticated;

notify pgrst, 'reload schema';
