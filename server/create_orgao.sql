-- Script para criar a tabela orgao e popular com dados distintos da tabela cpgf
-- A tabela orgao se relaciona com orgao_superior através de chave estrangeira

-- Conectar ao banco AUDITSIS (se necessário)
-- \c AUDITSIS;

-- Criar schema se não existir
CREATE SCHEMA IF NOT EXISTS transparencia;

-- Criar a tabela orgao
CREATE TABLE IF NOT EXISTS transparencia.orgao (
    codigo_orgao integer NOT NULL,
    nome_orgao text NOT NULL,
    codigo_orgao_superior integer NOT NULL,
    CONSTRAINT orgao_pkey PRIMARY KEY (codigo_orgao),
    CONSTRAINT orgao_codigo_orgao_superior_fkey 
        FOREIGN KEY (codigo_orgao_superior) 
        REFERENCES transparencia.orgao_superior(codigo_orgao_superior)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

-- Comentários nas colunas para documentação
COMMENT ON TABLE transparencia.orgao IS 'Tabela de órgãos extraída da tabela cpgf, relacionada com orgao_superior';
COMMENT ON COLUMN transparencia.orgao.codigo_orgao IS 'Código único do órgão';
COMMENT ON COLUMN transparencia.orgao.nome_orgao IS 'Nome do órgão';
COMMENT ON COLUMN transparencia.orgao.codigo_orgao_superior IS 'Código do órgão superior (chave estrangeira)';

-- Criar índice para melhorar performance nas consultas com chave estrangeira
CREATE INDEX IF NOT EXISTS idx_orgao_codigo_orgao_superior 
    ON transparencia.orgao(codigo_orgao_superior);

-- Inserir dados distintos da tabela cpgf na tabela orgao
-- Usando INSERT ... ON CONFLICT para evitar duplicatas caso o script seja executado múltiplas vezes
-- A relação com orgao_superior é mantida através do codigo_orgao_superior
INSERT INTO transparencia.orgao (codigo_orgao, nome_orgao, codigo_orgao_superior)
SELECT DISTINCT 
    c.codigo_orgao,
    c.nome_orgao,
    c.codigo_orgao_superior
FROM transparencia.cpgf c
WHERE c.codigo_orgao IS NOT NULL 
  AND c.nome_orgao IS NOT NULL
  AND c.codigo_orgao_superior IS NOT NULL
  -- Garantir que o codigo_orgao_superior existe na tabela orgao_superior
  AND EXISTS (
      SELECT 1 
      FROM transparencia.orgao_superior os 
      WHERE os.codigo_orgao_superior = c.codigo_orgao_superior
  )
ON CONFLICT (codigo_orgao) 
DO UPDATE SET 
    nome_orgao = EXCLUDED.nome_orgao,
    codigo_orgao_superior = EXCLUDED.codigo_orgao_superior;

-- Verificar os dados inseridos com join para mostrar o nome do órgão superior
SELECT 
    o.codigo_orgao,
    o.nome_orgao,
    o.codigo_orgao_superior,
    os.nome_orgao_superior,
    COUNT(*) OVER() as total_registros
FROM transparencia.orgao o
INNER JOIN transparencia.orgao_superior os 
    ON o.codigo_orgao_superior = os.codigo_orgao_superior
ORDER BY o.codigo_orgao_superior, o.codigo_orgao;

-- Verificar se há algum código sem nome ou nome sem código na tabela cpgf
SELECT 
    'Registros com codigo_orgao NULL' as tipo,
    COUNT(*) as quantidade
FROM transparencia.cpgf
WHERE codigo_orgao IS NULL
UNION ALL
SELECT 
    'Registros com nome_orgao NULL' as tipo,
    COUNT(*) as quantidade
FROM transparencia.cpgf
WHERE nome_orgao IS NULL
UNION ALL
SELECT 
    'Registros com codigo_orgao_superior NULL (não podem ser inseridos)' as tipo,
    COUNT(*) as quantidade
FROM transparencia.cpgf
WHERE codigo_orgao IS NOT NULL 
  AND nome_orgao IS NOT NULL
  AND codigo_orgao_superior IS NULL;

-- Verificar se há códigos de órgão superior que não existem na tabela orgao_superior
SELECT 
    'Registros com codigo_orgao_superior inexistente em orgao_superior' as tipo,
    COUNT(DISTINCT c.codigo_orgao_superior) as quantidade
FROM transparencia.cpgf c
WHERE c.codigo_orgao IS NOT NULL 
  AND c.nome_orgao IS NOT NULL
  AND c.codigo_orgao_superior IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 
      FROM transparencia.orgao_superior os 
      WHERE os.codigo_orgao_superior = c.codigo_orgao_superior
  );

