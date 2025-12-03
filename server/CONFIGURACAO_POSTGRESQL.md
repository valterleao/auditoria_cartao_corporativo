# Configuração do PostgreSQL para o Sistema de Auditoria

## Pré-requisitos

1. **PostgreSQL instalado** no sistema local
2. **Usuário postgres** com permissões adequadas
3. **Banco de dados `AUDITSIS`** criado

## Passos de Configuração

### 1. Criar o banco de dados

```bash
# Conectar ao PostgreSQL como superusuário
psql -U postgres

# Criar o banco de dados
CREATE DATABASE AUDITSIS;

# Sair do psql
\q
```

### 2. Executar o script de criação das tabelas

```bash
# No diretório do projeto server
cd server
psql -U postgres -f database.sql
```

### 3. Criar arquivo de configuração .env

Crie um arquivo `.env` no diretório `server/` com suas configurações:

```env
# Configuração do banco de dados
DATABASE_URL=postgresql://postgres:SUA_SENHA_AQUI@localhost:5432/AUDITSIS

# Configuração do servidor
PORT=4040
NODE_ENV=development
```

**IMPORTANTE:** Substitua `SUA_SENHA_AQUI` pela senha real do seu usuário postgres.

### 4. Verificar a conexão

Após configurar, reinicie o servidor:

```bash
cd server
npm run dev
```

O servidor deve mostrar "Database connected successfully" no console.

## Estrutura das Tabelas

### `transparencia.cpgf` - Transações CGPF

- Dados das transações dos cartões corporativos
- Campos principais: cpf_portador, data_transacao, valor_transacao, nome_favorecido, etc.

### `transparencia.auditoria_cartao` - Alertas de Auditoria

- Registros de alertas gerados pelo sistema
- Campos principais: id_teste, periodo_analisado, status_alerta, dados_transacao (JSONB)

## Teste das APIs

Após configurar corretamente, as APIs devem retornar dados reais do PostgreSQL:

- `GET /api/metrics` - Métricas agregadas das transações
- `GET /api/alerts` - Lista de alertas de auditoria
- `GET /api/transactions` - Lista de transações filtradas

## Troubleshooting

### Erro: "Database connection error"

- Verifique se o PostgreSQL está rodando
- Confirme a senha no arquivo `.env`
- Verifique se o banco `AUDITSIS` existe

### Erro: "relation transparencia.cpgf does not exist"

- Execute o script `database.sql` novamente
- Verifique se está conectado ao banco correto

### Ainda usa dados mockados

- O sistema tem fallback automático para dados mockados
- Verifique os logs do servidor para confirmar se conectou ao banco
