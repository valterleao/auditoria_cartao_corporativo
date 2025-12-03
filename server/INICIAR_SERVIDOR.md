# Guia para Iniciar o Servidor

## Pré-requisitos

1. **PostgreSQL rodando** na porta 5432
2. **Banco de dados `AUDITSIS` criado**
3. **Tabelas e funções criadas** (execute os scripts SQL)

## Passos para Iniciar

### 1. Verificar Configuração do Banco de Dados

Execute os scripts SQL na seguinte ordem:

```bash
# No terminal PostgreSQL ou usando psql
psql -U postgres -d AUDITSIS -f server/create_function_encrypt_password.sql
psql -U postgres -d AUDITSIS -f server/create_usuario.sql
`

### 2. Verificar se Tudo Está Configurado



```bash
psql -U postgres -d AUDITSIS -f server/verify_auth_setup.sql
```

Deve mostrar todas as verificações com ✓ (checkmark).

### 3. Instalar Dependências (se necessário)

```bash
cd server
npm install
```

### 4. Iniciar o Servidor

```bash
cd server
npm run dev
```

Você deve ver:
```
Database connected successfully
✓ Funções de autenticação verificadas
Server listening on http://localhost:4000
```

### 5. Testar a API

Abra no navegador ou use curl:
```bash
curl http://localhost:4000/api/health
```

Deve retornar: `{"status":"ok"}`

## Credenciais de Teste

- **Email/Login**: `administrador` ou `admin_audit_cc@gmail.com`
- **Senha**: `123456`

## Solução de Problemas

### Erro: "Failed to fetch"
- Verifique se o servidor está rodando na porta 4000
- Verifique se não há firewall bloqueando a conexão
- Verifique se o frontend está apontando para a porta correta (4000)

### Erro: "Database connection error"
- Verifique se o PostgreSQL está rodando
- Verifique as credenciais em `server/src/index.ts`
- Verifique se o banco `AUDITSIS` existe

### Erro: "Função verify_password não encontrada"
- Execute: `psql -U postgres -d AUDITSIS -f server/create_function_encrypt_password.sql`
- Verifique se a extensão `pgcrypto` está habilitada

### Erro: "Credenciais inválidas"
- Verifique se o usuário foi criado: `SELECT * FROM transparencia.usuario;`
- Verifique se a senha está criptografada (deve ter mais de 20 caracteres)
- Se necessário, atualize a senha:
  ```sql
  UPDATE transparencia.usuario
  SET senha_usuario = transparencia.encrypt_password('123456')
  WHERE login_usuario = 'administrador';
  ```

## Variáveis de Ambiente (Opcional)

Crie um arquivo `.env` na pasta `server/`:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/AUDITSIS
PORT=4000
NODE_ENV=development
```

