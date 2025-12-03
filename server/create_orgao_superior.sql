-- Script para criar a tabela orgao_superior e popular com dados distintos da tabela cpgf
-- Baseado na estrutura da tabela transparencia.cpgf

-- Conectar ao banco AUDITSIS (se necessário)
-- \c AUDITSIS;

-- Criar schema se não existir
CREATE SCHEMA IF NOT EXISTS transparencia;

-- Criar a tabela orgao_superior
CREATE TABLE IF NOT EXISTS transparencia.orgao_superior (
    codigo_orgao_superior integer NOT NULL,
    nome_orgao_superior text NOT NULL,
    CONSTRAINT orgao_superior_pkey PRIMARY KEY (codigo_orgao_superior)
);

-- Comentários nas colunas para documentação
COMMENT ON TABLE transparencia.orgao_superior IS 'Tabela de órgãos superiores extraída da tabela cpgf';
COMMENT ON COLUMN transparencia.orgao_superior.codigo_orgao_superior IS 'Código único do órgão superior';
COMMENT ON COLUMN transparencia.orgao_superior.nome_orgao_superior IS 'Nome do órgão superior';

-- Inserir dados distintos da tabela cpgf na tabela orgao_superior
-- Usando INSERT ... ON CONFLICT para evitar duplicatas caso o script seja executado múltiplas vezes
INSERT INTO transparencia.orgao_superior (codigo_orgao_superior, nome_orgao_superior)
SELECT DISTINCT 
    codigo_orgao_superior,
    nome_orgao_superior
FROM transparencia.cpgf
WHERE codigo_orgao_superior IS NOT NULL 
  AND nome_orgao_superior IS NOT NULL
ON CONFLICT (codigo_orgao_superior) 
DO UPDATE SET 
    nome_orgao_superior = EXCLUDED.nome_orgao_superior;

-- Verificar os dados inseridos
SELECT 
    codigo_orgao_superior,
    nome_orgao_superior,
    COUNT(*) OVER() as total_registros
FROM transparencia.orgao_superior
ORDER BY codigo_orgao_superior;

-- Verificar se há algum código sem nome ou nome sem código na tabela cpgf
SELECT 
    'Registros com codigo_orgao_superior NULL' as tipo,
    COUNT(*) as quantidade
FROM transparencia.cpgf
WHERE codigo_orgao_superior IS NULL
UNION ALL
SELECT 
    'Registros com nome_orgao_superior NULL' as tipo,
    COUNT(*) as quantidade
FROM transparencia.cpgf
WHERE nome_orgao_superior IS NULL;

