-- Criação de índices para melhorar performance em filtros por ano/mês
-- Campos: ano_extrato, mes_extrato em transparencia.cpgf

-- Índice individual em ano_extrato
CREATE INDEX IF NOT EXISTS idx_cpgf_ano_extrato
  ON transparencia.cpgf (ano_extrato);

-- Índice individual em mes_extrato
CREATE INDEX IF NOT EXISTS idx_cpgf_mes_extrato
  ON transparencia.cpgf (mes_extrato);

-- Índice composto ano_extrato + mes_extrato (mais usado em filtros combinados)
CREATE INDEX IF NOT EXISTS idx_cpgf_ano_mes_extrato
  ON transparencia.cpgf (ano_extrato, mes_extrato);


