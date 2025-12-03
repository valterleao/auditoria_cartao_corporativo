-- Script para remover alertas A5 existentes antes de reprocessar com a nova regra simplificada
-- A nova regra A5 verifica apenas se nome_favorecido é 'SEM INFORMACAO' ou 'NAO SE APLICA'

-- Remover todos os alertas A5 existentes
DELETE FROM transparencia.auditoria_cartao 
WHERE id_teste = 'A5';

-- Verificar quantos alertas A5 foram removidos
SELECT COUNT(*) as alertas_a5_restantes 
FROM transparencia.auditoria_cartao 
WHERE id_teste = 'A5';

-- Nota: Após executar este script, chame o endpoint POST /api/alerts/reprocess-a5
-- para reprocessar os alertas A5 com a nova regra simplificada

