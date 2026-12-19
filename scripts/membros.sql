-- In Priv: area de membros (assinaturas, conteudo privado, chat de saida e upsell).
-- Rode uma vez no SQL Editor do Supabase. Depois defina SUPABASE_SERVICE_ROLE_KEY nas variaveis do projeto.
-- Nenhuma tabela abaixo tem politica publica: so o servidor (chave de servico) le e escreve.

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

create index if not exists member_deliverables_page_idx on public.member_deliverables(page_slug, plan, published);

alter table public.member_settings enable row level security;
alter table public.member_entitlements enable row level security;
alter table public.member_deliverables enable row level security;
revoke all on public.member_settings from anon, authenticated, public;
revoke all on public.member_entitlements from anon, authenticated, public;
revoke all on public.member_deliverables from anon, authenticated, public;

-- Bucket privado: nenhum arquivo abre sem um link assinado gerado pelo servidor.
insert into storage.buckets (id, name, public, file_size_limit)
values ('member-content', 'member-content', false, 524288000)
on conflict (id) do update set public = false;

notify pgrst, 'reload schema';
