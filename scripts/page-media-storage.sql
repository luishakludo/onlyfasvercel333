-- ===========================================================
-- MÍDIAS DAS PÁGINAS (painel admin -> Páginas -> Mídias)
-- Rode UMA vez no SQL Editor do Supabase.
-- Cria o bucket público "page-media" para fotos e vídeos enviados pelo painel.
-- Os textos, preços e links das mídias ficam na tabela `settings` (já existe),
-- então nenhuma outra tabela é necessária.
-- ===========================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'page-media',
  'page-media',
  true,
  52428800, -- 50 MB por arquivo (limite do plano gratuito do Supabase)
  array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Leitura pública (as páginas de venda precisam mostrar as mídias)
drop policy if exists "page-media leitura publica" on storage.objects;
create policy "page-media leitura publica"
  on storage.objects for select
  using (bucket_id = 'page-media');

-- Envio: a rota /api/admin/upload só gera a URL de envio depois de validar o login do painel.
drop policy if exists "page-media envio" on storage.objects;
create policy "page-media envio"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'page-media');

-- Garante que a tabela de configuração existe (já deve existir no seu projeto)
create table if not exists public.settings (
  key text primary key,
  value text,
  updated_at timestamptz default now()
);
