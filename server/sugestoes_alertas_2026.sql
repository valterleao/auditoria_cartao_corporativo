-- Script com sugestões de novos tipos de alertas para auditoria em 2026
-- Baseado nos tipos de alertas existentes de 2025 (A1 a A6)
-- Schema: transparencia

-- Sugestões de novos alertas para implementação em 2026
-- Estes alertas complementam os existentes e visam melhorar a detecção de anomalias

-- A7 - Transações em horários não comerciais
-- Detecta transações realizadas fora do horário comercial padrão (antes das 8h ou após 20h)
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A7', 'A7 - Transações em horários não comerciais', 'Transações realizadas antes das 8h ou após 20h em dias úteis')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A8 - Transações em feriados nacionais
-- Identifica transações realizadas em feriados nacionais brasileiros
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A8', 'A8 - Transações em feriados nacionais', 'Compras realizadas em feriados nacionais brasileiros')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A9 - Transações com valores arredondados suspeitos
-- Detecta múltiplas transações com valores exatamente arredondados (ex: R$ 1.000,00, R$ 2.000,00)
-- que podem indicar tentativas de burlar limites
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A9', 'A9 - Valores arredondados suspeitos', 'Múltiplas transações com valores exatamente arredondados (múltiplos de R$ 1.000)')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A10 - Transações consecutivas no mesmo estabelecimento
-- Identifica múltiplas transações no mesmo estabelecimento em um curto período
-- que podem indicar tentativa de dividir uma compra grande
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A10', 'A10 - Transações consecutivas no mesmo estabelecimento', 'Mais de 2 transações no mesmo estabelecimento em menos de 2 horas')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A11 - Transações em estabelecimentos de alto risco
-- Detecta transações em categorias de estabelecimentos considerados de alto risco
-- (ex: cassinos, casas de apostas, joalherias premium)
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A11', 'A11 - Transações em estabelecimentos de alto risco', 'Compras em estabelecimentos categorizados como alto risco pela política')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A12 - Transações internacionais sem autorização prévia
-- Identifica transações realizadas no exterior sem prévia autorização
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A12', 'A12 - Transações internacionais não autorizadas', 'Transações realizadas no exterior sem autorização prévia documentada')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A13 - Transações acima do limite do portador
-- Detecta transações que excedem o limite individual configurado para o portador
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A13', 'A13 - Transações acima do limite do portador', 'Valor da transação excede o limite individual configurado para o portador')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A14 - Transações em locais geograficamente distantes
-- Identifica transações em locais geograficamente impossíveis (ex: duas transações
-- em cidades muito distantes em um curto período de tempo)
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A14', 'A14 - Transações em locais geograficamente distantes', 'Transações em locais fisicamente impossíveis de alcançar no intervalo de tempo')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A15 - Transações com favorecidos bloqueados
-- Detecta transações com CNPJ/CPF que estão na lista negra ou bloqueados
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A15', 'A15 - Transações com favorecidos bloqueados', 'CNPJ/CPF do favorecido consta na lista negra ou está bloqueado')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A16 - Transações com valores muito acima da média do portador
-- Identifica transações que são significativamente maiores que o padrão histórico do portador
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A16', 'A16 - Transações acima da média histórica', 'Valor da transação excede 300% da média histórica do portador nos últimos 6 meses')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A17 - Transações em estabelecimentos não relacionados à função
-- Detecta transações em categorias não relacionadas à função do portador
-- (ex: funcionário administrativo fazendo compras em lojas de equipamentos técnicos especializados)
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A17', 'A17 - Transações não relacionadas à função', 'Compras em estabelecimentos não relacionados à função/cargo do portador')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A18 - Transações sem comprovante fiscal
-- Identifica transações que não possuem comprovante fiscal associado após período determinado
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A18', 'A18 - Transações sem comprovante fiscal', 'Transações sem comprovante fiscal anexado após 7 dias da realização')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A19 - Transações com valores idênticos em sequência
-- Detecta múltiplas transações com exatamente o mesmo valor em sequência
-- que podem indicar tentativa de fraude ou erro sistemático
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A19', 'A19 - Transações com valores idênticos em sequência', 'Mais de 2 transações com valor exatamente idêntico em sequência')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- A20 - Transações que excedem orçamento do órgão
-- Identifica transações que fazem o total do mês exceder o orçamento alocado para o órgão
INSERT INTO transparencia.tipos_alertas (id, tipo, regra) VALUES
('A20', 'A20 - Transações que excedem orçamento do órgão', 'Soma das transações do mês excede o orçamento alocado para o órgão')
ON CONFLICT (id) DO UPDATE SET
    tipo = EXCLUDED.tipo,
    regra = EXCLUDED.regra;

-- Comentários sobre as sugestões:
-- 
-- A7-A8: Melhoram a detecção de transações em períodos atípicos
-- A9-A10: Detectam padrões suspeitos de tentativa de burlar limites
-- A11-A12: Identificam transações de alto risco ou não autorizadas
-- A13-A14: Validações de limites e consistência geográfica
-- A15-A16: Listas negras e análise comportamental
-- A17-A18: Conformidade com função e documentação
-- A19-A20: Detecção de padrões anômalos e controle orçamentário
--
-- Prioridade de implementação sugerida:
-- Alta: A7, A10, A13, A15, A18
-- Média: A8, A9, A11, A16, A19
-- Baixa: A12, A14, A17, A20

