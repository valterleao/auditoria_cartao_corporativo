-- Script para remover alertas A5 existentes e permitir reprocessamento
-- com a nova regra que inclui verificação de nome_favorecido

-- Remover todos os alertas A5 existentes
DELETE FROM transparencia.auditoria_cartao 
WHERE id_teste = 'A5';

-- Verificar quantos alertas A5 foram removidos
SELECT COUNT(*) as alertas_a5_removidos 
FROM transparencia.auditoria_cartao 
WHERE id_teste = 'A5';

-- Nota: Os alertas A5 serão reprocessados automaticamente quando:
-- 1. O endpoint /api/alerts for chamado com parâmetros from e to
-- 2. O endpoint /api/alerts/distribution for chamado com parâmetros from e to
-- 3. Qualquer operação que chame a função processarAlertas()

