# Sugestões de Novos Tipos de Alertas para Auditoria 2026

Este documento apresenta sugestões de novos tipos de alertas para implementação em 2026, baseados nos tipos de alertas existentes de 2025 (A1 a A6).

## Resumo dos Alertas Existentes (2025)

- **A1** - Limite diário por portador: Transações que ultrapassam R$ 5.000 em 24h
- **A2** - Limite mensal: Soma mensal que excede R$ 20.000
- **A3** - Transações em finais de semana: Compras realizadas em sábados e domingos
- **A4** - Saques em dinheiro: Operações de saque não permitidas pela política
- **A5** - Favorecido não cadastrado: CNPJ/CPF não consta na lista branca
- **A6** - Múltiplas transações rápidas: Mais de 3 transações em 1 hora (mesmo favorecido)

## Novos Alertas Sugeridos para 2026

### A7 - Transações em horários não comerciais
**Regra:** Transações realizadas antes das 8h ou após 20h em dias úteis

**Justificativa:** Detecta transações em horários atípicos que podem indicar uso indevido do cartão ou transações não relacionadas ao trabalho.

**Prioridade:** Alta

---

### A8 - Transações em feriados nacionais
**Regra:** Compras realizadas em feriados nacionais brasileiros

**Justificativa:** Complementa o A3 (fins de semana) identificando transações em feriados, quando normalmente não há atividade governamental.

**Prioridade:** Média

---

### A9 - Valores arredondados suspeitos
**Regra:** Múltiplas transações com valores exatamente arredondados (múltiplos de R$ 1.000)

**Justificativa:** Detecta possíveis tentativas de burlar limites através de transações com valores estratégicos (ex: R$ 1.000,00, R$ 2.000,00).

**Prioridade:** Média

---

### A10 - Transações consecutivas no mesmo estabelecimento
**Regra:** Mais de 2 transações no mesmo estabelecimento em menos de 2 horas

**Justificativa:** Identifica possíveis tentativas de dividir uma compra grande em múltiplas transações menores para evitar limites.

**Prioridade:** Alta

---

### A11 - Transações em estabelecimentos de alto risco
**Regra:** Compras em estabelecimentos categorizados como alto risco pela política

**Justificativa:** Detecta transações em categorias proibidas ou de alto risco (ex: cassinos, casas de apostas, joalherias premium).

**Prioridade:** Média

---

### A12 - Transações internacionais não autorizadas
**Regra:** Transações realizadas no exterior sem autorização prévia documentada

**Justificativa:** Identifica uso do cartão no exterior sem a devida autorização, que pode indicar uso indevido ou fraude.

**Prioridade:** Baixa (depende da frequência de viagens internacionais)

---

### A13 - Transações acima do limite do portador
**Regra:** Valor da transação excede o limite individual configurado para o portador

**Justificativa:** Complementa o A1 e A2 com limites personalizados por portador, considerando função e histórico.

**Prioridade:** Alta

---

### A14 - Transações em locais geograficamente distantes
**Regra:** Transações em locais fisicamente impossíveis de alcançar no intervalo de tempo

**Justificativa:** Detecta possíveis fraudes onde o mesmo cartão é usado em locais muito distantes em curto período (ex: São Paulo às 10h e Manaus às 10h30).

**Prioridade:** Baixa (requer dados de geolocalização)

---

### A15 - Transações com favorecidos bloqueados
**Regra:** CNPJ/CPF do favorecido consta na lista negra ou está bloqueado

**Justificativa:** Complementa o A5 identificando não apenas favorecidos não cadastrados, mas também aqueles que foram bloqueados por problemas anteriores.

**Prioridade:** Alta

---

### A16 - Transações acima da média histórica
**Regra:** Valor da transação excede 300% da média histórica do portador nos últimos 6 meses

**Justificativa:** Detecta anomalias comportamentais identificando transações que fogem significativamente do padrão histórico do portador.

**Prioridade:** Média

---

### A17 - Transações não relacionadas à função
**Regra:** Compras em estabelecimentos não relacionados à função/cargo do portador

**Justificativa:** Identifica possíveis desvios de finalidade, onde o cartão é usado para compras não relacionadas à função do servidor.

**Prioridade:** Baixa (requer mapeamento de funções e categorias de estabelecimentos)

---

### A18 - Transações sem comprovante fiscal
**Regra:** Transações sem comprovante fiscal anexado após 7 dias da realização

**Justificativa:** Garante conformidade documental, identificando transações que não possuem a documentação necessária para auditoria.

**Prioridade:** Alta

---

### A19 - Transações com valores idênticos em sequência
**Regra:** Mais de 2 transações com valor exatamente idêntico em sequência

**Justificativa:** Detecta possíveis erros sistemáticos ou tentativas de fraude através de transações duplicadas.

**Prioridade:** Média

---

### A20 - Transações que excedem orçamento do órgão
**Regra:** Soma das transações do mês excede o orçamento alocado para o órgão

**Justificativa:** Controle orçamentário preventivo, alertando quando o gasto mensal está próximo ou excede o orçamento planejado.

**Prioridade:** Baixa (requer integração com sistema orçamentário)

---

## Priorização de Implementação

### Alta Prioridade (Implementar primeiro)
- **A7** - Transações em horários não comerciais
- **A10** - Transações consecutivas no mesmo estabelecimento
- **A13** - Transações acima do limite do portador
- **A15** - Transações com favorecidos bloqueados
- **A18** - Transações sem comprovante fiscal

### Média Prioridade (Segunda fase)
- **A8** - Transações em feriados nacionais
- **A9** - Valores arredondados suspeitos
- **A11** - Transações em estabelecimentos de alto risco
- **A16** - Transações acima da média histórica
- **A19** - Transações com valores idênticos em sequência

### Baixa Prioridade (Terceira fase ou conforme necessidade)
- **A12** - Transações internacionais não autorizadas
- **A14** - Transações em locais geograficamente distantes
- **A17** - Transações não relacionadas à função
- **A20** - Transações que excedem orçamento do órgão

## Considerações Técnicas

### Dependências de Dados
Alguns alertas requerem dados adicionais que podem não estar disponíveis inicialmente:
- **A11, A17**: Requerem categorização de estabelecimentos
- **A12**: Requer flag de autorização de viagem internacional
- **A14**: Requer dados de geolocalização das transações
- **A18**: Requer integração com sistema de upload de comprovantes
- **A20**: Requer integração com sistema orçamentário

### Complexidade de Implementação
- **Baixa**: A7, A8, A9, A10, A13, A15, A19
- **Média**: A11, A16, A18
- **Alta**: A12, A14, A17, A20

## Próximos Passos

1. Revisar e aprovar as sugestões com a equipe de auditoria
2. Priorizar os alertas conforme necessidade e recursos disponíveis
3. Implementar os alertas de alta prioridade
4. Testar e validar as regras antes de colocar em produção
5. Monitorar a eficácia dos novos alertas e ajustar conforme necessário

## Arquivo SQL

O arquivo `sugestoes_alertas_2026.sql` contém os comandos SQL para inserir todos os novos tipos de alertas na tabela `transparencia.tipos_alertas`.

Para aplicar as sugestões:
```sql
\i server/sugestoes_alertas_2026.sql
```

Ou execute o arquivo diretamente no banco de dados PostgreSQL.

