-- Script para criar a tabela acao_tomada e popular com dados iniciais

-- Criar tabela acao_tomada
CREATE TABLE IF NOT EXISTS transparencia.acao_tomada (
    id_acao SERIAL PRIMARY KEY,
    nome_acao TEXT NOT NULL UNIQUE
);

-- Criar índice para melhorar performance
CREATE INDEX IF NOT EXISTS idx_acao_tomada_nome ON transparencia.acao_tomada(nome_acao);

-- Popular a tabela com os dados fornecidos
INSERT INTO transparencia.acao_tomada (nome_acao) VALUES
    ('Alerta imediato para o usuário'),
    ('Bloqueio temporário da transação'),
    ('Análise manual da operação'),
    ('Acompanhamento mensais das transações'),
    ('Envio de relatórios para análise'),
    ('Bloqueio preventivo em caso de excedente'),
    ('Solicitação de comprovação de origem dos recursos'),
    ('Alerta para operações não usuais'),
    ('Validação adicional de segurança'),
    ('Bloqueio automático de compras em horários específicos'),
    ('Auditoria posterior das transações'),
    ('Bloqueio imediato da operação'),
    ('Solicitação de autorização especial'),
    ('Registro da operação para análise antifraude'),
    ('Comunicação ao setor de segurança financeira'),
    ('Bloqueio da transação até regularizar cadastro'),
    ('Alerta para o cliente'),
    ('Inclusão automática na lista de bloqueio'),
    ('Auditoria para eventuais fraudes ou irregularidades'),
    ('Suspensão temporária da conta ou favorecido'),
    ('Verificação da legitimidade das transações'),
    ('Limite temporário de transações por hora'),
    ('Monitoramento reforçado para detectar padrões suspeitos')
ON CONFLICT (nome_acao) DO NOTHING;

-- Verificar os dados inseridos
SELECT id_acao, nome_acao FROM transparencia.acao_tomada ORDER BY id_acao;

