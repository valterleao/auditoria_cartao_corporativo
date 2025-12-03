-- Script para criar tabela de tokens de recuperação de senha

-- Criar tabela para armazenar tokens de recuperação de senha
CREATE TABLE IF NOT EXISTS transparencia.password_reset_token (
    id SERIAL PRIMARY KEY,
    id_usuario INTEGER NOT NULL REFERENCES transparencia.usuario(id_usuario) ON DELETE CASCADE,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Criar índice para melhorar performance
CREATE INDEX IF NOT EXISTS idx_password_reset_token ON transparencia.password_reset_token(token);
CREATE INDEX IF NOT EXISTS idx_password_reset_user ON transparencia.password_reset_token(id_usuario);
CREATE INDEX IF NOT EXISTS idx_password_reset_expires ON transparencia.password_reset_token(expires_at);

-- Limpar tokens expirados (executar periodicamente)
-- DELETE FROM transparencia.password_reset_token WHERE expires_at < NOW();

