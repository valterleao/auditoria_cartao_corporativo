-- Script para criar as tabelas do sistema de auditoria de cartões corporativos
-- Baseado nas tabelas transparencia.cpgf e transparencia.auditoria_cartao

-- Criar banco de dados AUDITSIS
CREATE DATABASE AUDITSIS;

-- Conectar ao banco AUDITSIS
\c AUDITSIS;

-- Criar schema se não existir
CREATE SCHEMA IF NOT EXISTS transparencia;

-- Table: transparencia.cpgf (dados das transações)
CREATE TABLE IF NOT EXISTS transparencia.cpgf (
    codigo_orgao_superior integer,
    nome_orgao_superior text,
    codigo_orgao integer,
    nome_orgao text,
    codigo_unidade_gestora integer,
    nome_unidade_gestora text,
    ano_extrato integer,
    mes_extrato integer,
    cpf_portador character varying(20),
    nome_portador text,
    cnpj_ou_cpf_favorecido character varying(15),
    nome_favorecido text,
    transacao text,
    data_transacao timestamp with time zone,
    valor_transacao numeric(14,2),
    CONSTRAINT cpgf_mes_extrato_check CHECK (mes_extrato IS NULL OR mes_extrato >= 1 AND mes_extrato <= 12),
    CONSTRAINT cpgf_valor_transacao_check CHECK (valor_transacao IS NULL OR valor_transacao >= 0::numeric)
);

-- Table: transparencia.auditoria_cartao (dados de auditoria/alertas)
CREATE TABLE IF NOT EXISTS transparencia.auditoria_cartao (
    id integer NOT NULL DEFAULT nextval('transparencia.auditoria_cartao_id_seq'::regclass),
    data_execucao timestamp without time zone DEFAULT now(),
    periodo_analisado date,
    id_teste character varying(10),
    cpf_portador_hash bytea,
    dados_transacao jsonb,
    status_alerta character varying(20) DEFAULT 'pendente',
    responsavel character varying(50),
    data_resolucao timestamp without time zone,
    acao_tomada text,
    CONSTRAINT auditoria_cartao_pkey PRIMARY KEY (id)
);

-- Criar sequence se não existir
CREATE SEQUENCE IF NOT EXISTS transparencia.auditoria_cartao_id_seq;

-- Table: transparencia.tipos_alertas (tipos de alertas do sistema)
CREATE TABLE IF NOT EXISTS transparencia.tipos_alertas (
    id character varying(10) NOT NULL,
    tipo text NOT NULL,
    regra text NOT NULL,
    CONSTRAINT tipos_alertas_pkey PRIMARY KEY (id)
);

-- Inserir dados de exemplo na tabela cpgf
INSERT INTO transparencia.cpgf (
    codigo_orgao_superior, nome_orgao_superior, codigo_orgao, nome_orgao,
    codigo_unidade_gestora, nome_unidade_gestora, ano_extrato, mes_extrato,
    cpf_portador, nome_portador, cnpj_ou_cpf_favorecido, nome_favorecido,
    transacao, data_transacao, valor_transacao
) VALUES
(1, 'Ministério da Fazenda', 1, 'Secretaria do Tesouro Nacional', 1, 'STN', 2025, 1, '12345678901', 'João Silva', '33000167000191', 'Posto Ipiranga', 'Compra', '2025-01-15 14:30:00+00', 350.00),
(1, 'Ministério da Fazenda', 1, 'Secretaria do Tesouro Nacional', 1, 'STN', 2025, 1, '98765432109', 'Maria Santos', '00000000000000', 'ATM Banco Central', 'Saque', '2025-01-15 16:45:00+00', 3000.00),
(1, 'Ministério da Fazenda', 1, 'Secretaria do Tesouro Nacional', 1, 'STN', 2025, 1, '45678912345', 'Pedro Oliveira', '12345678000190', 'Restaurante Gourmet', 'Compra', '2025-01-13 11:20:00+00', 850.00),
(1, 'Ministério da Fazenda', 1, 'Secretaria do Tesouro Nacional', 1, 'STN', 2025, 1, '78912345678', 'Ana Costa', '98765432000110', 'Hotel Premium', 'Compra', '2025-01-14 09:15:00+00', 2300.00),
(1, 'Ministério da Fazenda', 1, 'Secretaria do Tesouro Nacional', 1, 'STN', 2025, 1, '32165498732', 'Carlos Souza', '11222333000144', 'Livraria Tech', 'Compra', '2025-01-12 15:30:00+00', 450.00);

-- Inserir dados de exemplo na tabela auditoria_cartao
INSERT INTO transparencia.auditoria_cartao (
    periodo_analisado, id_teste, cpf_portador_hash, dados_transacao, status_alerta
) VALUES
('2025-01-15', 'A1', decode('12345678901', 'hex'), '{"valor": "12.500,00", "favorecido": "Transação acima do limite diário"}', 'pendente'),
('2025-01-14', 'A4', decode('98765432109', 'hex'), '{"valor": "3.000,00", "favorecido": "Saque em dinheiro detectado"}', 'pendente'),
('2025-01-13', 'A3', decode('45678912345', 'hex'), '{"valor": "850,00", "favorecido": "Transação em final de semana"}', 'pendente');

-- Inserir dados dos tipos de alertas
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A1', 'A1 - Limite diário por portador', 'Transações que ultrapassam R$ 5.000 em 24h'),
('A2', 'A2 - Limite mensal', 'Soma mensal que excede R$ 20.000'),
('A3', 'A3 - Transações em finais de semana', 'Compras realizadas em sábados e domingos'),
('A4', 'A4 - Saques em dinheiro', 'Operações de saque não permitidas pela política'),
('A5', 'A5 - Favorecido não cadastrado', 'CNPJ/CPF não consta na lista branca'),
('A6', 'A6 - Múltiplas transações rápidas', 'Mais de 3 transações em 1 hora (mesmo favorecido)')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;
