-- Schema applied on Supabase. Queue contains only explicitly removed test registrations.
create table if not exists public.limpeza_testes (id uuid primary key, video_key text not null, foto_key text, criado_em timestamptz not null default now());
alter table public.limpeza_testes enable row level security;
revoke all on public.limpeza_testes from public,anon,authenticated;
grant select,delete on public.limpeza_testes to service_role;
