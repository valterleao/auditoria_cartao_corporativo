-- Script para criar a tabela usuario e popular com dados iniciais

-- Habilitar extensão pgcrypto se não estiver habilitada (necessária para criptografia)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Criar tabela usuario
CREATE TABLE IF NOT EXISTS transparencia.usuario (
    id_usuario SERIAL PRIMARY KEY,
    login_usuario VARCHAR(100) NOT NULL UNIQUE,
    funcao_usuario VARCHAR(100) NOT NULL,
    senha_usuario VARCHAR(255) NOT NULL,
    email_usuario VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Criar índices para melhorar performance
CREATE INDEX IF NOT EXISTS idx_usuario_login ON transparencia.usuario(login_usuario);
CREATE INDEX IF NOT EXISTS idx_usuario_email ON transparencia.usuario(email_usuario);

-- Criar função para criptografar senha (se ainda não existir)
CREATE OR REPLACE FUNCTION transparencia.encrypt_password(senha_plain TEXT)
RETURNS TEXT AS $$
BEGIN
    -- Usar crypt com bcrypt para criptografar a senha
    RETURN crypt(senha_plain, gen_salt('bf', 10));
END;
$$ LANGUAGE plpgsql;

-- Popular a tabela com o usuário administrador (senha será criptografada)
INSERT INTO transparencia.usuario (id_usuario, login_usuario, funcao_usuario, senha_usuario, email_usuario)
VALUES (
    1,
    'administrador',
    'Administrador',
    transparencia.encrypt_password('123456'),
    'admin_audit_cc@gmail.com'
)
ON CONFLICT (id_usuario) DO UPDATE
SET 
    login_usuario = EXCLUDED.login_usuario,
    funcao_usuario = EXCLUDED.funcao_usuario,
    senha_usuario = EXCLUDED.senha_usuario,
    email_usuario = EXCLUDED.email_usuario,
    updated_at = NOW();

-- Verificar os dados inseridos
SELECT id_usuario, login_usuario, funcao_usuario, email_usuario, created_at 
FROM transparencia.usuario 
ORDER BY id_usuario;

