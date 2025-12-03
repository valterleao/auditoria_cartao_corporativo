-- Script para adicionar campo id incremental na tabela transparencia.cpgf
-- Este script cria o campo id, atualiza os registros existentes e define como PRIMARY KEY

-- Conectar ao banco AUDITSIS (se necessário)
-- \c AUDITSIS;

-- Verificar se a coluna id já existe e criar se necessário
DO $$
BEGIN
    -- Adicionar coluna id se não existir
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'transparencia' 
        AND table_name = 'cpgf' 
        AND column_name = 'id'
    ) THEN
        -- Adicionar coluna id como INTEGER (sem SERIAL inicialmente para poder atualizar valores)
        ALTER TABLE transparencia.cpgf ADD COLUMN id INTEGER;
        
        RAISE NOTICE 'Coluna id adicionada com sucesso!';
    ELSE
        RAISE NOTICE 'Coluna id já existe na tabela cpgf.';
    END IF;
END $$;

-- Atualizar os registros existentes com valores incrementais baseados na ordem de data_transacao
-- (só executa se a coluna foi criada e ainda não tem valores)
UPDATE transparencia.cpgf
SET id = subquery.row_num
FROM (
    SELECT 
        ctid, -- Identificador físico da linha no PostgreSQL
        ROW_NUMBER() OVER (ORDER BY data_transacao ASC, valor_transacao ASC) as row_num
    FROM transparencia.cpgf
    WHERE id IS NULL
) AS subquery
WHERE transparencia.cpgf.ctid = subquery.ctid AND transparencia.cpgf.id IS NULL;

-- Criar sequence para auto-incremento
CREATE SEQUENCE IF NOT EXISTS transparencia.cpgf_id_seq;

-- Definir o próximo valor da sequence baseado no maior id existente
SELECT setval(
    'transparencia.cpgf_id_seq', 
    COALESCE((SELECT MAX(id) FROM transparencia.cpgf), 0), 
    true
);

-- Alterar coluna para usar a sequence como DEFAULT
ALTER TABLE transparencia.cpgf 
ALTER COLUMN id SET DEFAULT nextval('transparencia.cpgf_id_seq');

-- Tornar a coluna NOT NULL (se ainda não for)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'transparencia' 
        AND table_name = 'cpgf' 
        AND column_name = 'id'
        AND is_nullable = 'YES'
    ) THEN
        ALTER TABLE transparencia.cpgf ALTER COLUMN id SET NOT NULL;
    END IF;
END $$;

-- Adicionar PRIMARY KEY constraint (se não existir)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE table_schema = 'transparencia' 
        AND table_name = 'cpgf' 
        AND constraint_name = 'cpgf_pkey'
    ) THEN
        ALTER TABLE transparencia.cpgf ADD CONSTRAINT cpgf_pkey PRIMARY KEY (id);
    END IF;
END $$;

-- Fazer a sequence pertencer à coluna da tabela
ALTER SEQUENCE transparencia.cpgf_id_seq OWNED BY transparencia.cpgf.id;

-- Verificar o resultado
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'transparencia' 
AND table_name = 'cpgf' 
AND column_name = 'id';

-- Mostrar alguns exemplos de registros atualizados
SELECT id, data_transacao, valor_transacao, nome_portador
FROM transparencia.cpgf
ORDER BY id
LIMIT 10;

