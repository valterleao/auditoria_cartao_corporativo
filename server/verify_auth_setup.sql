-- Script para verificar se as funções de autenticação estão configuradas corretamente

-- Verificar se a extensão pgcrypto está habilitada
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto'
        ) THEN 'pgcrypto está habilitada ✓'
        ELSE 'pgcrypto NÃO está habilitada ✗'
    END as status_pgcrypto;

-- Verificar se a função encrypt_password existe
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_proc p
            JOIN pg_namespace n ON p.pronamespace = n.oid
            WHERE n.nspname = 'transparencia' 
            AND p.proname = 'encrypt_password'
        ) THEN 'Função encrypt_password existe ✓'
        ELSE 'Função encrypt_password NÃO existe ✗'
    END as status_encrypt;

-- Verificar se a função verify_password existe
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_proc p
            JOIN pg_namespace n ON p.pronamespace = n.oid
            WHERE n.nspname = 'transparencia' 
            AND p.proname = 'verify_password'
        ) THEN 'Função verify_password existe ✓'
        ELSE 'Função verify_password NÃO existe ✗'
    END as status_verify;

-- Verificar se a tabela usuario existe e tem dados
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'transparencia' 
            AND table_name = 'usuario'
        ) THEN 'Tabela usuario existe ✓'
        ELSE 'Tabela usuario NÃO existe ✗'
    END as status_table;

-- Verificar se há usuários cadastrados
SELECT 
    COUNT(*) as total_usuarios,
    CASE 
        WHEN COUNT(*) > 0 THEN 'Há usuários cadastrados ✓'
        ELSE 'NÃO há usuários cadastrados ✗'
    END as status_usuarios
FROM transparencia.usuario;

-- Verificar se as senhas estão criptografadas
SELECT 
    id_usuario,
    login_usuario,
    email_usuario,
    CASE 
        WHEN LENGTH(senha_usuario) > 20 AND senha_usuario LIKE '$2%' THEN 'Senha criptografada (bcrypt) ✓'
        WHEN LENGTH(senha_usuario) > 20 THEN 'Senha criptografada ✓'
        ELSE 'Senha em texto plano ✗'
    END as status_senha
FROM transparencia.usuario;

-- Testar a função verify_password com o usuário administrador
SELECT 
    'Teste de verificação de senha' as teste,
    transparencia.verify_password('123456', senha_usuario) as senha_valida,
    login_usuario
FROM transparencia.usuario 
WHERE login_usuario = 'administrador';

