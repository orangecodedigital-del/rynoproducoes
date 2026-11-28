CREATE TABLE IF NOT EXISTS inscricoes (
 id TEXT PRIMARY KEY,
 criado_em TEXT NOT NULL,
 teste INTEGER NOT NULL CHECK(teste IN(0,1)),
 nome TEXT NOT NULL, artistico TEXT NOT NULL, whatsapp TEXT NOT NULL, email TEXT NOT NULL,
 nascimento TEXT NOT NULL, cidade TEXT NOT NULL, instagram TEXT NOT NULL, modalidade TEXT NOT NULL,
 versao_regulamento TEXT NOT NULL, aceite_regulamento INTEGER NOT NULL, aceite_imagem INTEGER NOT NULL, novidades INTEGER NOT NULL,
 video_key TEXT NOT NULL UNIQUE, video_nome TEXT NOT NULL, video_tipo TEXT NOT NULL, video_bytes INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'recebida'
);
CREATE INDEX IF NOT EXISTS inscricoes_ordem ON inscricoes(criado_em DESC,id DESC);
CREATE INDEX IF NOT EXISTS inscricoes_teste ON inscricoes(teste,criado_em DESC);
CREATE TABLE IF NOT EXISTS limites (chave TEXT PRIMARY KEY, quantidade INTEGER NOT NULL, expira INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS limites_expira ON limites(expira);
