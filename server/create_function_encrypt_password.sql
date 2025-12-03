-- Script para criar função de criptografia de senha

-- Habilitar extensão pgcrypto se não estiver habilitada
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Criar função para criptografar senha
CREATE OR REPLACE FUNCTION transparencia.encrypt_password(senha_plain TEXT)
RETURNS TEXT AS $$
BEGIN
    -- Usar crypt com bcrypt para criptografar a senha
    -- O gen_salt('bf') gera um salt usando o algoritmo Blowfish (bcrypt)
    RETURN crypt(senha_plain, gen_salt('bf', 10));
END;
$$ LANGUAGE plpgsql;

-- Criar função para verificar senha
CREATE OR REPLACE FUNCTION transparencia.verify_password(senha_plain TEXT, senha_hash TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    -- Compara a senha em texto plano com o hash armazenado
    RETURN senha_hash = crypt(senha_plain, senha_hash);
END;
$$ LANGUAGE plpgsql;

-- Atualizar a senha do usuário administrador para usar a versão criptografada
UPDATE transparencia.usuario
SET senha_usuario = transparencia.encrypt_password('123456')
WHERE login_usuario = 'administrador';

-- Verificar se a senha foi atualizada (mostra apenas o hash, não a senha original)
SELECT 
    id_usuario, 
    login_usuario, 
    funcao_usuario, 
    email_usuario,
    CASE 
        WHEN LENGTH(senha_usuario) > 20 THEN 'Senha criptografada'
        ELSE 'Senha em texto plano'
    END as status_senha
FROM transparencia.usuario 
WHERE login_usuario = 'administrador';

-- Exemplo de uso da função de verificação
-- SELECT transparencia.verify_password('123456', (SELECT senha_usuario FROM transparencia.usuario WHERE login_usuario = 'administrador'));

