-- Painel admin: lista de todas as contas criadas (aba Membros).
-- Requer scripts/inpriv-contas.sql ja executado. Rode no SQL Editor do Supabase.
--
-- A tabela public.accounts e fechada para o site (anon). Esta funcao e a unica porta:
-- so devolve as contas se receber o token da sessao do painel admin, calculado do mesmo
-- jeito que o app calcula (HMAC-SHA256 de 'admin-session-v1' com a senha do painel).

create extension if not exists pgcrypto;

create or replace function public.inpriv_admin_accounts(p_admin_token text)
returns json
language plpgsql
stable
security definer
set search_path = public, extensions
as $fn$
declare
  v_password text;
begin
  select trim(coalesce(value::text, '')) into v_password
  from public.settings
  where key = 'admin_password';

  if v_password is null or v_password = '' or v_password = '16102812' then
    v_password := '151515';
  end if;

  if coalesce(p_admin_token, '') <> encode(hmac('admin-session-v1', v_password, 'sha256'), 'hex') then
    return null;
  end if;

  return coalesce((
    select json_agg(t order by t."createdAt" desc)
    from (
      select a.id, a.username, a.email, a.created_at as "createdAt"
      from public.accounts a
      order by a.created_at desc
      limit 5000
    ) t
  ), '[]'::json);
end
$fn$;

revoke all on function public.inpriv_admin_accounts(text) from public;
grant execute on function public.inpriv_admin_accounts(text) to anon, authenticated;

notify pgrst, 'reload schema';
