# Configuração de Variáveis de Ambiente

## Arquivo .env

Crie um arquivo `.env` na pasta `server/` com as seguintes configurações:

```env
# Configuração do Banco de Dados
DATABASE_URL=postgresql://postgres:password@localhost:5432/AUDITSIS

# Configuração do Servidor
PORT=4000
NODE_ENV=development

# URL do Frontend (para links de recuperação de senha)
# IMPORTANTE: Use HTTP (não HTTPS) e a porta correta do seu frontend
# A porta padrão do Vite neste projeto é 8080
FRONTEND_URL=http://localhost:8080

# Configuração de Email (SMTP) - Opcional
# Se não configurar, o sistema usará Ethereal Email em desenvolvimento
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_SECURE=false
# SMTP_USER=seu-email@gmail.com
# SMTP_PASS=sua-senha-de-app
# SMTP_FROM="Cartão Corporativo" <seu-email@gmail.com>
```

## Portas Padrão

- **Frontend (Vite)**: `http://localhost:8080`
- **Backend (Express)**: `http://localhost:4000`

## Importante

⚠️ **Sempre use HTTP (não HTTPS) em desenvolvimento local!**

O erro `ERR_SSL_PROTOCOL_ERROR` geralmente ocorre quando:
- A URL está usando HTTPS em vez de HTTP
- A porta está incorreta
- O frontend não está rodando

## Verificação

Para verificar se está tudo correto:

1. Certifique-se de que o frontend está rodando em `http://localhost:8080`
2. Certifique-se de que o backend está rodando em `http://localhost:4000`
3. Verifique se `FRONTEND_URL` no `.env` está como `http://localhost:8080` (não `https://`)

