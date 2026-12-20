-- In Priv: separa o conteudo entregue em "post" (feed + perfil, com legenda) e "media" (grade em massa).
-- Rode uma vez no SQL Editor do Supabase, depois de scripts/membros.sql.

alter table public.member_deliverables
  add column if not exists section text not null default 'media' check (section in ('post', 'media'));

create index if not exists member_deliverables_section_idx on public.member_deliverables(page_slug, section, published);

notify pgrst, 'reload schema';
