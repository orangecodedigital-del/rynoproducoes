# Ativação de inscrições — RYNO
O backend fica no projeto Pages `rynoproducoes`, na conta exclusiva RYNO. O repositório do concurso continua separado; a API pública usa a rota oficial. 
1. Criar D1 `ryno-inscricoes` e executar o SQL de `infra/inscricoes.sql` no console D1.
2. Criar bucket R2 Standard privado `ryno-videos`. Não ativar URL pública. R2 pode exigir ativação de cobrança por uso.
3. No projeto Pages `rynoproducoes` > Settings > Bindings, adicionar D1 `RYNO_DB` e R2 `RYNO_VIDEOS`, apenas Production. 
4. Settings > Variables and Secrets: adicionar segredos `RYNO_ADMIN_PASSWORD` (mínimo 16 caracteres, forte e exclusivo) e `RYNO_SESSION_SECRET` (mínimo 32 caracteres aleatórios, diferente da senha). Não registrar segredos em GitHub nem no chat.
5. Redeploy. Abrir https://rynoproducoes.pages.dev/concurso-de-humor/producao/ e entrar; botão de teste permite enviar antes de 07/12. Inscrições públicas de 07/12 00:00 até 18/12 23:59, horário de Brasília. Testes ficam marcados. Limite técnico 20 MB. Duração verificada no navegador; produção deve verificar o arquivo recebido. Dados e vídeos não são públicos. Não publicar dados de teste como participantes reais.
6. Confirmar a versão final do regulamento antes da abertura oficial: a versão 2.1 ainda contém a disposição 14.5 de minuta.
