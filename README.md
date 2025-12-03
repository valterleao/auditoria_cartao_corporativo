# auditoria_cartao_corporativo

Sistema de Auditoria de Cartão Corporativo - Disciplina de Auditoria de Sistemas - UNI7 - Prof(a). Lina

---

# Documentação Técnica: Programas de Testes de Auditoria de Cartões Corporativos

## 1. Introdução

Este documento apresenta a documentação técnica completa do sistema de auditoria de cartões corporativos, detalhando os programas de testes definidos, as regras adotadas, as ações de tratamento de situações que descumprem as regras, bem como a implementação dos testes e a forma de armazenamento dos resultados.

O sistema foi desenvolvido para realizar auditoria contínua e automatizada de transações realizadas com cartões corporativos, identificando possíveis irregularidades, violações de políticas e comportamentos suspeitos que necessitam de análise e tratamento pelos responsáveis.

---

## 2. Programas de Testes Definidos e Regras Adotadas

O sistema implementa um conjunto de programas de testes (alertas) que são executados automaticamente sobre as transações cadastradas. Cada programa de teste possui uma regra específica que define quando um alerta deve ser gerado.

### 2.1. Estrutura dos Programas de Testes

Os programas de testes são armazenados na tabela `transparencia.tipos_alertas` do banco de dados PostgreSQL, contendo as seguintes informações:

- **ID do Teste**: Identificador único do programa de teste (ex: A1, A2, A3, etc.)
- **Tipo**: Nome descritivo do teste
- **Regra**: Descrição detalhada da regra de detecção

### 2.2. Programas de Testes Implementados (2025)

#### **A1 - Limite Diário por Portador**

**Regra de Detecção:**

- Detecta quando a soma das transações de um mesmo portador em um período de 24 horas (mesmo dia) ultrapassa R$ 5.000,00.

**Implementação Técnica:**

- Agrupa todas as transações por CPF do portador e por data (dia)
- Calcula o valor total das transações para cada combinação portador/dia
- Gera alerta quando o total excede R$ 5.000,00
- Armazena o valor total acumulado e a data da última transação do dia

**Severidade:** Crítica (Critical)

---

#### **A2 - Limite Mensal**

**Regra de Detecção:**

- Detecta quando a soma das transações de um mesmo portador em um mês calendário ultrapassa R$ 20.000,00.

**Implementação Técnica:**

- Agrupa todas as transações por CPF do portador e por mês/ano
- Calcula o valor total das transações para cada combinação portador/mês
- Gera alerta quando o total excede R$ 20.000,00
- Armazena o valor total acumulado mensal e a data da última transação do mês

**Severidade:** Alta (High)

---

#### **A3 - Transações em Finais de Semana**

**Regra de Detecção:**

- Detecta transações realizadas em sábados (dia 6) ou domingos (dia 0) da semana.

**Implementação Técnica:**

- Verifica o dia da semana de cada transação usando a função `getDay()` da data
- Gera alerta para transações realizadas em sábado (6) ou domingo (0)
- Armazena informações completas da transação, incluindo favorecido e valor

**Severidade:** Média (Medium)

---

#### **A4 - Saques em Dinheiro**

**Regra de Detecção:**

- Detecta operações de saque em dinheiro, que são proibidas pela política de uso dos cartões corporativos.

**Implementação Técnica:**

- Verifica se o campo `transacao` contém a palavra "saque" (case-insensitive)
- Gera alerta para qualquer transação identificada como saque
- Armazena informações do favorecido (geralmente ATM ou banco) e valor do saque

**Severidade:** Crítica (Critical)

---

#### **A5 - Favorecido Não Cadastrado**

**Regra de Detecção:**

- Detecta transações com favorecidos que não possuem informações válidas, indicando possível favorecido não cadastrado na lista branca.

**Implementação Técnica:**

- Verifica se o campo `nome_favorecido` contém valores inválidos:
  - "SEM INFORMACAO" (em maiúsculas)
  - "NAO SE APLICA" (em maiúsculas)
- Gera alerta quando o nome do favorecido corresponde a esses valores
- Armazena informações da transação incluindo CNPJ/CPF do favorecido (se disponível)

**Severidade:** Alta (High)

---

#### **A6 - Múltiplas Transações Rápidas**

**Regra de Detecção:**

- Detecta quando ocorrem mais de 3 transações com o mesmo favorecido em um intervalo de 1 hora.

**Implementação Técnica:**

- Agrupa transações por CNPJ/CPF do favorecido
- Ordena transações por data/hora
- Para cada transação, verifica quantas outras transações ocorreram no mesmo favorecido dentro de 1 hora
- Gera alerta quando o número de transações no intervalo excede 3
- Armazena o total de transações no intervalo e o valor acumulado

**Severidade:** Alta (High)

---

### 2.3. Classificação de Severidade

O sistema classifica os alertas em quatro níveis de severidade:

1. **Crítica (Critical)**: Alertas A1 e A4 com status não resolvido

   - Limite diário excedido
   - Saques em dinheiro

2. **Alta (High)**: Outros tipos de alerta (A2, A3, A5, A6) com status não resolvido

   - Limite mensal excedido
   - Transações em finais de semana
   - Favorecido não cadastrado
   - Múltiplas transações rápidas

3. **Média (Medium)**: Alertas com status "pendente"

   - Aguardando análise inicial

4. **Baixa (Low)**: Alertas com status "resolvido"
   - Já foram analisados e tratados

---

## 3. Ações de Tratamento de Situações que Descumprem as Regras

Quando um alerta é gerado, o sistema implementa um fluxo de tratamento estruturado que permite rastreabilidade completa do processo de análise e resolução.

### 3.1. Estados do Alerta

Os alertas podem estar em três estados distintos:

1. **Pendente (pendente)**

   - Estado inicial de todos os alertas gerados
   - Aguardando análise pelo responsável
   - Não possui responsável ou data de resolução atribuídos

2. **Em Análise (em_analise)**

   - Alerta foi atribuído a um responsável para análise
   - Quando o status é atualizado para "em_analise", o sistema automaticamente:
     - Registra o nome do usuário logado no campo `responsavel`
     - Registra a data e hora atual no campo `data_resolucao`
   - Permite rastrear quando e por quem o alerta foi colocado em análise

3. **Resolvido (resolvido)**
   - Alerta foi analisado e uma ação foi tomada
   - Quando o status é atualizado para "resolvido", o sistema exige:
     - Nome do responsável (usuário logado)
     - Seleção de uma "Ação Tomada" da lista de ações cadastradas
   - Automaticamente registra:
     - Nome do responsável no campo `responsavel`
     - Data e hora atual no campo `data_resolucao`
     - Ação tomada selecionada no campo `acao_tomada`

### 3.2. Ações Tomadas

O sistema mantém uma tabela de ações tomadas (`transparencia.acao_tomada`) que contém as ações padrão que podem ser selecionadas ao resolver um alerta. As ações são pré-cadastradas e podem incluir:

- Aprovação da transação após análise
- Solicitação de esclarecimentos ao portador
- Bloqueio temporário do cartão
- Encaminhamento para investigação
- Outras ações definidas pela organização

### 3.3. Fluxo de Tratamento

```
1. Alerta Gerado (Status: Pendente)
   ↓
2. Usuário clica em "Analisar"
   ↓
3. Usuário seleciona novo status:
   - Se "em_analise":
     * Registra responsável (usuário logado)
     * Registra data/hora atual
   - Se "resolvido":
     * Exige seleção de "Ação Tomada"
     * Registra responsável (usuário logado)
     * Registra data/hora atual
     * Registra ação tomada
   ↓
4. Alerta atualizado no banco de dados
   ↓
5. Histórico completo mantido para auditoria
```

### 3.4. Rastreabilidade

O sistema mantém rastreabilidade completa através dos seguintes campos:

- **responsavel**: Nome do usuário que analisou/resolveu o alerta
- **data_resolucao**: Data e hora em que o alerta foi colocado em análise ou resolvido
- **acao_tomada**: Ação específica tomada para resolver o alerta
- **status_alerta**: Estado atual do alerta (pendente, em_analise, resolvido)
- **data_execucao**: Data e hora em que o alerta foi gerado pelo sistema

---

## 4. Implementação dos Testes

### 4.1. Arquitetura do Sistema

O sistema é implementado utilizando uma arquitetura cliente-servidor:

- **Frontend**: React com TypeScript, utilizando componentes modernos e interface responsiva
- **Backend**: Node.js com Express.js e TypeScript
- **Banco de Dados**: PostgreSQL com schema `transparencia`

### 4.2. Processamento de Alertas

A função `processarAlertas(from: string, to: string)` é responsável por executar todos os programas de testes sobre as transações de um período específico.

#### 4.2.1. Fluxo de Processamento

```
1. Buscar tipos de alertas cadastrados
   ↓
2. Buscar transações do período especificado
   ↓
3. Verificar alertas já existentes (evitar duplicatas)
   ↓
4. Para cada tipo de alerta:
   a. Executar lógica específica do teste
   b. Identificar transações que violam a regra
   c. Criar registros de alerta para novas violações
   ↓
5. Inserir novos alertas no banco de dados
   ↓
6. Retornar quantidade de alertas gerados
```

#### 4.2.2. Prevenção de Duplicatas

O sistema utiliza uma estratégia de prevenção de duplicatas baseada em:

- Combinação de `id_teste` + `id_cpgf` (ID da transação)
- Verificação prévia de alertas existentes no período
- Uso de `Set` para verificação eficiente de duplicatas

#### 4.2.3. Processamento por Tipo de Teste

Cada tipo de teste possui uma implementação específica dentro de um `switch` statement:

**A1 - Limite Diário:**

```typescript
// Agrupa transações por portador e dia
// Calcula total por dia
// Gera alerta se total > R$ 5.000
```

**A2 - Limite Mensal:**

```typescript
// Agrupa transações por portador e mês
// Calcula total por mês
// Gera alerta se total > R$ 20.000
```

**A3 - Finais de Semana:**

```typescript
// Verifica dia da semana de cada transação
// Gera alerta se dia = 0 (domingo) ou 6 (sábado)
```

**A4 - Saques:**

```typescript
// Verifica se transacao contém "saque"
// Gera alerta para qualquer saque detectado
```

**A5 - Favorecido Não Cadastrado:**

```typescript
// Verifica se nome_favorecido é inválido
// Gera alerta se "SEM INFORMACAO" ou "NAO SE APLICA"
```

**A6 - Múltiplas Transações Rápidas:**

```typescript
// Agrupa por favorecido
// Verifica transações em janela de 1 hora
// Gera alerta se > 3 transações no intervalo
```

### 4.3. Execução dos Testes

Os testes são executados automaticamente quando:

1. **Requisição de Listagem de Alertas com Período:**

   - Quando a API recebe uma requisição `GET /api/alerts` com parâmetros `from` e `to`
   - O sistema processa os alertas antes de retornar os resultados

2. **Processamento Sob Demanda:**
   - Os testes podem ser executados sob demanda através da interface web
   - O processamento ocorre de forma assíncrona

### 4.4. Performance e Otimização

- **Processamento em Lote**: Todos os testes são executados em uma única passada sobre as transações
- **Agregação Eficiente**: Uso de estruturas de dados otimizadas (Record, Set) para agrupamento
- **Prevenção de Duplicatas**: Verificação prévia evita processamento desnecessário
- **Indexação**: Campos críticos são indexados no banco de dados para consultas rápidas

---

## 5. Armazenamento dos Resultados dos Testes

### 5.1. Estrutura do Banco de Dados

Os resultados dos testes são armazenados na tabela `transparencia.auditoria_cartao`, que possui a seguinte estrutura:

```sql
CREATE TABLE transparencia.auditoria_cartao (
    id integer PRIMARY KEY,
    data_execucao timestamp DEFAULT now(),
    periodo_analisado date,
    id_teste character varying(10),
    id_cpgf integer,
    cpf_portador_hash bytea,
    dados_transacao jsonb,
    status_alerta character varying(20) DEFAULT 'pendente',
    responsavel character varying(50),
    data_resolucao timestamp,
    acao_tomada text
);
```

### 5.2. Campos e Significados

#### **id**

- Identificador único do alerta
- Gerado automaticamente pela sequência `auditoria_cartao_id_seq`
- Tipo: INTEGER (auto-incremento)

#### **data_execucao**

- Data e hora em que o alerta foi gerado pelo sistema
- Preenchido automaticamente com `NOW()` no momento da inserção
- Tipo: TIMESTAMP WITHOUT TIME ZONE

#### **periodo_analisado**

- Data da transação que gerou o alerta
- Usado para filtragem e agrupamento por período
- Tipo: DATE

#### **id_teste**

- Identificador do programa de teste que gerou o alerta
- Referencia `transparencia.tipos_alertas.id`
- Valores possíveis: A1, A2, A3, A4, A5, A6
- Tipo: CHARACTER VARYING(10)

#### **id_cpgf**

- Referência à transação original na tabela `transparencia.cpgf`
- Permite relacionar o alerta à transação específica
- Tipo: INTEGER (Foreign Key)

#### **cpf_portador_hash**

- Hash do CPF do portador (para proteção de dados sensíveis)
- Armazenado em formato BYTEA (binário)
- Permite identificação do portador sem expor o CPF completo
- Tipo: BYTEA

#### **dados_transacao**

- Dados adicionais da transação em formato JSON
- Contém informações como:
  - `valor`: Valor da transação ou total acumulado
  - `favorecido`: Nome do favorecido
  - `cnpj_favorecido`: CNPJ/CPF do favorecido
  - `cpf_portador`: CPF do portador (para referência)
  - `data_transacao`: Data/hora da transação
  - `quantidade_transacoes`: Número de transações (para A6)
- Tipo: JSONB (JSON Binary)

#### **status_alerta**

- Estado atual do alerta
- Valores possíveis:
  - `pendente`: Aguardando análise
  - `em_analise`: Em análise por responsável
  - `resolvido`: Resolvido com ação tomada
- Tipo: CHARACTER VARYING(20)
- Valor padrão: `'pendente'`

#### **responsavel**

- Nome do usuário responsável pela análise/resolução do alerta
- Preenchido automaticamente quando status muda para `em_analise` ou `resolvido`
- Obtido do `localStorage` do navegador (dados do usuário logado)
- Tipo: CHARACTER VARYING(50)

#### **data_resolucao**

- Data e hora em que o alerta foi colocado em análise ou resolvido
- Preenchido automaticamente com `NOW()` quando status muda para `em_analise` ou `resolvido`
- Permite rastrear quando cada alerta foi tratado
- Tipo: TIMESTAMP WITHOUT TIME ZONE

#### **acao_tomada**

- Ação específica tomada para resolver o alerta
- Referencia `transparencia.acao_tomada.nome_acao`
- Obrigatório apenas quando status é `resolvido`
- Tipo: TEXT

### 5.3. Relacionamentos

A tabela `auditoria_cartao` possui os seguintes relacionamentos:

1. **Com `tipos_alertas`:**

   - `id_teste` → `tipos_alertas.id`
   - Permite obter nome e regra do teste

2. **Com `cpgf`:**

   - `id_cpgf` → `cpgf.id`
   - Permite acessar dados completos da transação original

3. **Com `acao_tomada`:**
   - `acao_tomada` → `acao_tomada.nome_acao`
   - Relacionamento textual (não é foreign key)

### 5.4. Proteção de Dados Sensíveis

O sistema implementa proteção de dados sensíveis através de:

1. **Hash de CPF:**

   - CPF do portador é armazenado como hash (BYTEA)
   - Não é possível recuperar o CPF original a partir do hash
   - Apenas o hash é usado para agrupamento e identificação

2. **Dados Sigilosos:**
   - Quando o CPF não está disponível, o sistema exibe "Dados Sigilosos"
   - Transações com dados sigilosos são incluídas nas análises mas não expõem informações pessoais

### 5.5. Consultas e Relatórios

O sistema permite consultas flexíveis através da API REST:

- **Listagem de Alertas:** `GET /api/alerts`

  - Suporta filtros por período, tipo de teste, status, severidade
  - Paginação para grandes volumes de dados
  - Busca textual em múltiplos campos

- **Distribuição de Alertas:** `GET /api/alerts/distribution`

  - Agregação por tipo de teste
  - Contagem e valores totais
  - Cálculo de severidade baseado em percentual de pendentes

- **Detalhes do Alerta:** `GET /api/alerts/:id`
  - Informações completas de um alerta específico
  - Inclui dados da transação relacionada

### 5.6. Exportação de Dados

O sistema permite exportação de dados em formato CSV:

- **Relatório Completo de Análises:**

  - Resumo executivo com métricas
  - Distribuição por regras de auditoria
  - Detalhamento completo de todos os alertas
  - Inclui informações de responsável, data de resolução e ação tomada

- **Sugestões de Alertas para 2026:**
  - Exportação das sugestões de novos tipos de alertas
  - Inclui ID, tipo, regra e prioridade

---

## 6. Considerações Técnicas Adicionais

### 6.1. Escalabilidade

O sistema foi projetado para escalar com grandes volumes de dados:

- Processamento em lote eficiente
- Uso de índices no banco de dados
- Paginação de resultados
- Cache de tipos de alertas

### 6.2. Manutenibilidade

- Código modular e bem estruturado
- Separação de responsabilidades
- Documentação inline
- Tipos TypeScript para type safety

### 6.3. Segurança

- Proteção de dados sensíveis (hash de CPF)
- Validação de entrada em todas as APIs
- Autenticação de usuários
- Logs de auditoria

### 6.4. Extensibilidade

O sistema foi projetado para facilitar a adição de novos tipos de alertas:

- Estrutura de dados flexível
- Processamento baseado em configuração (tabela `tipos_alertas`)
- Switch statement facilmente extensível
- Documentação de novos alertas sugeridos para 2026

---

## 7. Conclusão

O sistema de auditoria de cartões corporativos implementa um conjunto robusto de programas de testes automatizados que identificam violações de políticas e comportamentos suspeitos. O sistema mantém rastreabilidade completa através de campos de responsável, data de resolução e ação tomada, permitindo auditoria completa do processo de tratamento de alertas.

A implementação utiliza tecnologias modernas e escaláveis, com armazenamento estruturado em banco de dados PostgreSQL e interface web responsiva. O sistema está preparado para extensão com novos tipos de alertas conforme necessário.

---

**Versão do Documento:** 1.0  
**Data de Criação:** 2025  
**Última Atualização:** 2025  
**Autor:** Sistema Corporate Card Guardian
