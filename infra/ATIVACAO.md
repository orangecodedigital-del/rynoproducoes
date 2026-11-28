# Ativação RYNO — Supabase

Projeto PostgreSQL: ryno-producoes (xccodfmxyklkcdrfuggd), organização RYNO, região São Paulo.
Tabelas eventos, inscricoes, limites, RPC ryno_limite e bucket privado ryno-videos já criados.
O backend permanece no Cloudflare Pages rynoproducoes. Não criar D1/R2 nem GitHub Actions.

## Cloudflare Pages
Em Settings > Variables and Secrets, Production, adicionar como secrets:
- RYNO_SUPABASE_SECRET: chave Secret (sb_secret_...) do projeto, ou service_role legada.
- RYNO_ADMIN_PASSWORD: senha exclusiva de produção com pelo menos 8 caracteres (recomendados 12 ou mais).
A chave de assinatura de sessões é derivada no servidor da chave secreta Supabase, com HKDF e separação de finalidade. Alterar a senha de produção ou a chave do Supabase invalida sessões anteriores. Nenhuma terceira variável é necessária.
Não colocar segredos no GitHub, no HTML nem em mensagens. Redeploy após salvar.

## Verificação
1. Abrir /concurso-de-humor/api/status e confirmar ready=true.
2. Abrir /concurso-de-humor/producao/, entrar e fazer inscrição de teste.
3. Conferir protocolo, registro marcado TESTE e reprodução do vídeo.
4. Confirmar que acesso anônimo à listagem e aos vídeos retorna 401.
5. Confirmar regulamento final antes de abrir inscrições de 28/11 a 18/12/2026.
O limite de armazenamento Free é compartilhado e deve ser monitorado. A duração do vídeo é validada no navegador e deve ser conferida pela produção. Nenhum teste real foi executado ainda.
