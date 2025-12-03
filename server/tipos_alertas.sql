-- Script para criar a tabela de tipos de alertas
-- Schema: transparencia

-- Criar schema se não existir
CREATE SCHEMA IF NOT EXISTS transparencia;

-- Table: transparencia.tipos_alertas
CREATE TABLE IF NOT EXISTS transparencia.tipos_alertas (
    id character varying(10) NOT NULL,
    tipo text NOT NULL,
    regra text NOT NULL,
    CONSTRAINT tipos_alertas_pkey PRIMARY KEY (id)
);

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

