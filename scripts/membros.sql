-- In Priv: area de membros (assinaturas, conteudo privado, chat de saida e upsell).
-- Rode UMA vez no SQL Editor do Supabase (pode rodar de novo sem problema).
-- Nao precisa de SUPABASE_SERVICE_ROLE_KEY: usa a mesma conexao do resto do site (chave publica).
-- Requer scripts/inpriv-contas.sql ja executado (tabela public.accounts).

-- Configuracao do chat de saida e das ofertas de upsell.
create table if not exists public.member_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Direito de acesso: uma linha por pagamento aprovado.
-- account_id fica vazio ate o cliente vincular a compra a uma conta (login ou cadastro na tela de entrega).
create table if not exists public.member_entitlements (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.accounts(id) on delete set null,
  page_slug text not null,
  plan text not null check (plan in ('basic', 'exclusive', 'vip')),
  source_ref text not null unique,
  status text not null default 'active' check (status in ('active', 'canceling', 'canceled')),
  amount numeric,
  currency text,
  upsell_offer text,
  buyer_email text,
  stripe_subscription_id text,
  renews_at timestamptz,
  ends_at timestamptz,
  canceled_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists member_entitlements_account_idx on public.member_entitlements(account_id, page_slug);
create index if not exists member_entitlements_page_idx on public.member_entitlements(page_slug);

-- Conteudo entregue: o arquivo fica no bucket privado, a linha diz de qual pagina e plano ele e.
-- section: "post" aparece no feed e no perfil (com legenda); "media" vai para a grade em massa.
create table if not exists public.member_deliverables (
  id uuid primary key default gen_random_uuid(),
  page_slug text not null,
  plan text not null check (plan in ('basic', 'exclusive', 'vip')),
  kind text not null check (kind in ('photo', 'video')),
  collection text not null default 'Geral',
  title text not null default '',
  description text not null default '',
  storage_path text not null unique,
  position int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.member_deliverables
  add column if not exists section text not null default 'media' check (section in ('post', 'media'));

create index if not exists member_deliverables_page_idx on public.member_deliverables(page_slug, plan, published);
create index if not exists member_deliverables_section_idx on public.member_deliverables(page_slug, section, published);

-- Acesso pela chave publica, igual as outras tabelas do site. As rotas do servidor
-- validam a sessao do cliente ou o login do painel antes de ler ou gravar.
alter table public.member_settings enable row level security;
alter table public.member_entitlements enable row level security;
alter table public.member_deliverables enable row level security;

grant select, insert, update, delete on public.member_settings to anon, authenticated;
grant select, insert, update, delete on public.member_entitlements to anon, authenticated;
grant select, insert, update, delete on public.member_deliverables to anon, authenticated;

drop policy if exists "member_settings acesso" on public.member_settings;
create policy "member_settings acesso" on public.member_settings
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "member_entitlements acesso" on public.member_entitlements;
create policy "member_entitlements acesso" on public.member_entitlements
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "member_deliverables acesso" on public.member_deliverables;
create policy "member_deliverables acesso" on public.member_deliverables
  for all to anon, authenticated using (true) with check (true);

-- Bucket privado: nenhum arquivo abre sem um link assinado gerado pelo servidor.
insert into storage.buckets (id, name, public, file_size_limit)
values ('member-content', 'member-content', false, 524288000)
on conflict (id) do update set public = false;

-- O servidor gera os links assinados (leitura e envio) com a chave publica.
drop policy if exists "member-content leitura" on storage.objects;
create policy "member-content leitura" on storage.objects
  for select to anon, authenticated using (bucket_id = 'member-content');

drop policy if exists "member-content envio" on storage.objects;
create policy "member-content envio" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'member-content');

drop policy if exists "member-content remocao" on storage.objects;
create policy "member-content remocao" on storage.objects
  for delete to anon, authenticated using (bucket_id = 'member-content');

notify pgrst, 'reload schema';
