# Configuração de Email para Recuperação de Senha

Este documento explica como configurar o envio de emails para a funcionalidade de recuperação de senha.

## Opções de Configuração

### Opção 1: Ethereal Email (Desenvolvimento/Testes)

**Recomendado para desenvolvimento e testes**

O sistema usa automaticamente o Ethereal Email quando não há configuração SMTP. O Ethereal cria contas de teste temporárias e exibe a URL de preview no console.

**Vantagens:**
- Não requer configuração
- Ideal para desenvolvimento
- Emails não são enviados de verdade, apenas previews

**Como usar:**
- Não configure nenhuma variável SMTP
- O sistema criará automaticamente uma conta de teste
- Verifique o console do servidor para ver a URL de preview do email

### Opção 2: Gmail

**Recomendado para produção com Gmail**

1. Ative a "Verificação em duas etapas" na sua conta Google
2. Gere uma "Senha de app":
   - Acesse: https://myaccount.google.com/apppasswords
   - Selecione "App" e "Outro (nome personalizado)"
   - Digite "Cartão Corporativo" e clique em "Gerar"
   - Copie a senha gerada (16 caracteres)

3. Configure no arquivo `.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-email@gmail.com
SMTP_PASS=senha-de-app-gerada
SMTP_FROM="Cartão Corporativo" <seu-email@gmail.com>
```

### Opção 3: SendGrid

**Recomendado para produção profissional**

1. Crie uma conta em https://sendgrid.com
2. Gere uma API Key:
   - Dashboard → Settings → API Keys
   - Create API Key
   - Dê um nome e selecione "Full Access"
   - Copie a API Key gerada

3. Configure no arquivo `.env`:

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=SG.sua-api-key-aqui
SMTP_FROM="Cartão Corporativo" <noreply@seudominio.com>
```

### Opção 4: Outros Provedores SMTP

Para outros provedores (Mailgun, Amazon SES, etc.), configure as variáveis apropriadas:

```env
SMTP_HOST=seu-servidor-smtp.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-usuario
SMTP_PASS=sua-senha
SMTP_FROM="Cartão Corporativo" <seu-email@seudominio.com>
```

## Variáveis de Ambiente

Adicione as seguintes variáveis no arquivo `.env` na pasta `server/`:

```env
# URL do Frontend (para links de recuperação)
# IMPORTANTE: Use HTTP (não HTTPS) e a porta correta do seu frontend
FRONTEND_URL=http://localhost:8080

# Configuração SMTP (opcional - se não configurar, usa Ethereal)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-email@gmail.com
SMTP_PASS=sua-senha
SMTP_FROM="Cartão Corporativo" <seu-email@gmail.com>
```

## Testando a Configuração

1. Inicie o servidor:
```bash
cd server
npm run dev
```

2. Solicite recuperação de senha através da interface

3. Verifique:
   - **Com Ethereal**: Veja o console do servidor para a URL de preview
   - **Com SMTP configurado**: Verifique a caixa de entrada do email informado

## Troubleshooting

### Erro: "Invalid login"
- Verifique se as credenciais estão corretas
- Para Gmail, certifique-se de usar uma "Senha de app", não a senha normal
- Verifique se a verificação em duas etapas está ativada (Gmail)

### Erro: "Connection timeout"
- Verifique se a porta está correta (587 para TLS, 465 para SSL)
- Verifique se o firewall não está bloqueando
- Tente usar `SMTP_SECURE=true` com porta 465

### Email não chega
- Verifique a pasta de spam
- Verifique se o `SMTP_FROM` está configurado corretamente
- Verifique os logs do servidor para erros

### Em desenvolvimento, quero ver o email
- Use Ethereal Email (não configure SMTP)
- O console mostrará uma URL de preview do email
- Acesse a URL para ver como o email ficará

## Segurança

⚠️ **IMPORTANTE:**
- Nunca commite o arquivo `.env` no repositório
- Use variáveis de ambiente no servidor de produção
- Para Gmail, sempre use "Senha de app", nunca a senha da conta
- Mantenha as credenciais seguras e rotacione-as periodicamente

