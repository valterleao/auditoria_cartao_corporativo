-- Script para adicionar chaves estrangeiras na tabela cpgf
-- Relacionando com as tabelas orgao_superior e orgao

-- Verificar e adicionar foreign key para orgao_superior
DO $$
BEGIN
    -- Verificar se a constraint já existe
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE table_schema = 'transparencia' 
        AND table_name = 'cpgf' 
        AND constraint_name = 'cpgf_codigo_orgao_superior_fkey'
    ) THEN
        -- Adicionar foreign key para orgao_superior
        ALTER TABLE transparencia.cpgf 
        ADD CONSTRAINT cpgf_codigo_orgao_superior_fkey 
        FOREIGN KEY (codigo_orgao_superior) 
        REFERENCES transparencia.orgao_superior(codigo_orgao_superior)
        ON DELETE SET NULL
        ON UPDATE CASCADE;
        
        RAISE NOTICE 'Foreign key cpgf_codigo_orgao_superior_fkey adicionada com sucesso!';
    ELSE
        RAISE NOTICE 'Foreign key cpgf_codigo_orgao_superior_fkey já existe.';
    END IF;
END $$;

-- Verificar e adicionar foreign key para orgao
DO $$
BEGIN
    -- Verificar se a constraint já existe
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE table_schema = 'transparencia' 
        AND table_name = 'cpgf' 
        AND constraint_name = 'cpgf_codigo_orgao_fkey'
    ) THEN
        -- Adicionar foreign key para orgao
        ALTER TABLE transparencia.cpgf 
        ADD CONSTRAINT cpgf_codigo_orgao_fkey 
        FOREIGN KEY (codigo_orgao) 
        REFERENCES transparencia.orgao(codigo_orgao)
        ON DELETE SET NULL
        ON UPDATE CASCADE;
        
        RAISE NOTICE 'Foreign key cpgf_codigo_orgao_fkey adicionada com sucesso!';
    ELSE
        RAISE NOTICE 'Foreign key cpgf_codigo_orgao_fkey já existe.';
    END IF;
END $$;

-- Criar índices para melhorar performance nas consultas com foreign keys
CREATE INDEX IF NOT EXISTS idx_cpgf_codigo_orgao_superior 
    ON transparencia.cpgf(codigo_orgao_superior);

CREATE INDEX IF NOT EXISTS idx_cpgf_codigo_orgao 
    ON transparencia.cpgf(codigo_orgao);

-- Verificar constraints criadas
SELECT 
    constraint_name,
    constraint_type
FROM information_schema.table_constraints
WHERE table_schema = 'transparencia' 
AND table_name = 'cpgf'
AND constraint_type = 'FOREIGN KEY'
ORDER BY constraint_name;

-- Verificar índices criados
SELECT 
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'transparencia' 
AND tablename = 'cpgf'
AND indexname LIKE 'idx_cpgf_%'
ORDER BY indexname;

