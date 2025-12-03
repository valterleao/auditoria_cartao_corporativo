-- Script para adicionar campo id_cpgf na tabela transparencia.auditoria_cartao
-- Este campo relaciona o registro de auditoria com o registro da tabela cpgf

-- Verificar se a coluna id_cpgf já existe e criar se necessário
DO $$
BEGIN
    -- Adicionar coluna id_cpgf se não existir
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'transparencia' 
        AND table_name = 'auditoria_cartao' 
        AND column_name = 'id_cpgf'
    ) THEN
        -- Adicionar coluna id_cpgf como INTEGER (referência à tabela cpgf)
        ALTER TABLE transparencia.auditoria_cartao ADD COLUMN id_cpgf INTEGER;
        
        -- Adicionar FOREIGN KEY constraint para relacionar com cpgf.id
        ALTER TABLE transparencia.auditoria_cartao 
        ADD CONSTRAINT auditoria_cartao_id_cpgf_fkey 
        FOREIGN KEY (id_cpgf) REFERENCES transparencia.cpgf(id);
        
        -- Criar índice para melhorar performance nas consultas
        CREATE INDEX IF NOT EXISTS idx_auditoria_cartao_id_cpgf 
        ON transparencia.auditoria_cartao(id_cpgf);
        
        RAISE NOTICE 'Coluna id_cpgf adicionada com sucesso!';
    ELSE
        RAISE NOTICE 'Coluna id_cpgf já existe na tabela auditoria_cartao.';
    END IF;
END $$;

-- Verificar o resultado
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'transparencia' 
AND table_name = 'auditoria_cartao' 
AND column_name = 'id_cpgf';

-- Verificar constraints
SELECT 
    constraint_name,
    constraint_type
FROM information_schema.table_constraints
WHERE table_schema = 'transparencia' 
AND table_name = 'auditoria_cartao'
AND constraint_name LIKE '%id_cpgf%';

