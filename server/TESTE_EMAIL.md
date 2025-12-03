# Como Testar o Envio de Email

## Passo a Passo para Testar

### 1. Verificar se o servidor está rodando

```bash
cd server
npm run dev
```

### 2. Solicitar recuperação de senha

1. Acesse a página de login
2. Clique em "Esqueceu a Senha?"
3. Digite o email ou login de um usuário cadastrado
4. Clique em "Enviar"

### 3. Verificar os logs no console do servidor

Você deve ver logs detalhados como:

```
=== INICIANDO ENVIO DE EMAIL ===
Email destinatário: usuario@email.com
URL de reset: http://localhost:5173/reset-password?token=...
SMTP configurado: false
[EMAIL SERVICE] Criando transporter...
[EMAIL SERVICE] Criando conta de teste no Ethereal Email...
[EMAIL SERVICE] Conta Ethereal criada com sucesso
[EMAIL SERVICE] Enviando email...
[EMAIL SERVICE] De: "Cartão Corporativo" <...>
[EMAIL SERVICE] Para: usuario@email.com
[EMAIL SERVICE] Email enviado! MessageId: <...>
✅ Email enviado com sucesso!
```

### 4. Se usar Ethereal Email (desenvolvimento)

Você verá uma mensagem como:

```
==================================================
📧 EMAIL DE RECUPERAÇÃO DE SENHA ENVIADO
==================================================
⚠️  ATENÇÃO: Este é um email de TESTE (Ethereal Email)
📬 Em produção, o email será enviado de verdade

🔗 PREVIEW URL (clique para ver o email):
https://ethereal.email/message/...

💡 Dica: Copie e cole esta URL no navegador para ver
   como o email ficará para o usuário.
==================================================
```

**Copie a URL de preview e cole no navegador para ver o email!**

### 5. Se usar SMTP configurado

- O email será enviado de verdade para o endereço informado
- Verifique a caixa de entrada (e spam)
- Os logs mostrarão "✅ Email enviado via SMTP configurado"

## Problemas Comuns

### ❌ "Erro ao criar conta Ethereal"

**Causa:** Problema de conexão com o serviço Ethereal

**Solução:**
- Verifique sua conexão com a internet
- Tente novamente após alguns segundos
- Em último caso, configure um SMTP real

### ❌ "Email não foi enviado"

**Causa:** Erro no envio do email

**Solução:**
- Verifique os logs detalhados no console
- Se usar SMTP, verifique as credenciais no `.env`
- Em desenvolvimento, use a URL retornada na resposta da API

### ❌ "Preview URL não disponível"

**Causa:** Problema com Ethereal Email

**Solução:**
- Use a URL retornada na resposta da API (em desenvolvimento)
- Configure um SMTP real para testes mais confiáveis

## Usando a URL Diretamente (Desenvolvimento)

Se o email não for enviado, mas você tiver a URL de reset:

1. Copie a URL que aparece nos logs ou na resposta da API
2. Cole no navegador
3. Você será redirecionado para a página de alteração de senha
4. Digite a nova senha

## Configurando SMTP Real

Para receber emails de verdade, configure no arquivo `.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-email@gmail.com
SMTP_PASS=sua-senha-de-app
SMTP_FROM="Cartão Corporativo" <seu-email@gmail.com>
```

Veja `CONFIGURACAO_EMAIL.md` para mais detalhes.

