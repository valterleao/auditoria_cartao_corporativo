-- Script para adicionar campo status na tabela usuario

-- Adicionar coluna status se não existir
ALTER TABLE transparencia.usuario 
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Ativo' CHECK (status IN ('Ativo', 'Bloqueado'));

-- Atualizar todos os usuários existentes para 'Ativo' se o campo estiver NULL
UPDATE transparencia.usuario 
SET status = 'Ativo' 
WHERE status IS NULL;

-- Criar índice para melhorar performance em consultas por status
CREATE INDEX IF NOT EXISTS idx_usuario_status ON transparencia.usuario(status);

-- Verificar os dados
SELECT id_usuario, login_usuario, email_usuario, funcao_usuario, status 
FROM transparencia.usuario 
ORDER BY id_usuario;

