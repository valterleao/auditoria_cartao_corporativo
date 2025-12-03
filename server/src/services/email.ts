import nodemailer from "nodemailer";

// Configuração do transporter de email
const createTransporter = async () => {
  // Se não houver configuração SMTP, usar Ethereal Email (apenas para desenvolvimento)
  if (!process.env.SMTP_HOST) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Configuração SMTP é obrigatória em produção. Configure SMTP_HOST, SMTP_USER e SMTP_PASS."
      );
    }
    // Criar conta de teste no Ethereal Email
    try {
      const testAccount = await nodemailer.createTestAccount();
      console.log(
        "[EMAIL SERVICE] Criando conta de teste no Ethereal Email..."
      );
      console.log("[EMAIL SERVICE] Conta Ethereal criada com sucesso");
      return nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    } catch (error) {
      console.error("Erro ao criar conta Ethereal:", error);
      throw new Error("Não foi possível configurar o serviço de email");
    }
  }

  // Usar configuração SMTP fornecida
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_SECURE === "true", // true para 465, false para outras portas
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

// Template HTML para email de recuperação de senha
const getPasswordResetEmailTemplate = (resetUrl: string, userName: string) => {
  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Recuperação de Senha - Cartão Corporativo</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
    <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
            <td style="padding: 40px 20px; text-align: center;">
                <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="padding: 40px 20px 20px; text-align: center; background-color: #3b82f6; border-radius: 8px 8px 0 0;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 24px;">Cartão Corporativo</h1>
                            <p style="margin: 5px 0 0; color: #e0e7ff; font-size: 14px;">Sistema de Auditoria Contínua</p>
                        </td>
                    </tr>
                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px 30px;">
                            <h2 style="margin: 0 0 20px; color: #1f2937; font-size: 20px;">Recuperação de Senha</h2>
                            <p style="margin: 0 0 20px; color: #4b5563; font-size: 16px; line-height: 1.6;">
                                Olá ${userName || "Usuário"},
                            </p>
                            <p style="margin: 0 0 30px; color: #4b5563; font-size: 16px; line-height: 1.6;">
                                Recebemos uma solicitação para redefinir a senha da sua conta. Clique no botão abaixo para criar uma nova senha:
                            </p>
                            <!-- Button -->
                            <table role="presentation" style="width: 100%; margin: 30px 0;">
                                <tr>
                                    <td style="text-align: center;">
                                        <a href="${resetUrl}" style="display: inline-block; padding: 14px 32px; background-color: #3b82f6; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">Alterar Senha</a>
                                    </td>
                                </tr>
                            </table>
                            <p style="margin: 30px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
                                Se você não solicitou esta alteração, ignore este email. Sua senha permanecerá a mesma.
                            </p>
                            <p style="margin: 20px 0 0; color: #9ca3af; font-size: 12px; line-height: 1.6;">
                                Este link expirará em 1 hora por motivos de segurança.
                            </p>
                            <p style="margin: 20px 0 0; color: #9ca3af; font-size: 12px; line-height: 1.6;">
                                Se o botão não funcionar, copie e cole o link abaixo no seu navegador:<br>
                                <a href="${resetUrl}" style="color: #3b82f6; word-break: break-all;">${resetUrl}</a>
                            </p>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 20px 30px; text-align: center; background-color: #f9fafb; border-radius: 0 0 8px 8px;">
                            <p style="margin: 0; color: #6b7280; font-size: 12px;">
                                © ${new Date().getFullYear()} Cartão Corporativo. Todos os direitos reservados.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
  `;
};

// Função para enviar email de recuperação de senha
export const sendPasswordResetEmail = async (
  email: string,
  resetUrl: string,
  userName?: string
): Promise<{ success: boolean; messageId?: string; error?: string }> => {
  try {
    console.log("[EMAIL SERVICE] Criando transporter...");
    const transporter = await createTransporter();
    console.log("[EMAIL SERVICE] Transporter criado com sucesso");

    const mailOptions = {
      from:
        process.env.SMTP_FROM ||
        `"Cartão Corporativo" <${
          process.env.SMTP_USER || "noreply@cartaocorporativo.com"
        }>`,
      to: email,
      subject: "Recuperação de Senha - Cartão Corporativo",
      html: getPasswordResetEmailTemplate(resetUrl, userName || "Usuário"),
    };

    console.log("[EMAIL SERVICE] Enviando email...");
    console.log("[EMAIL SERVICE] De:", mailOptions.from);
    console.log("[EMAIL SERVICE] Para:", mailOptions.to);

    const info = await transporter.sendMail(mailOptions);
    console.log("[EMAIL SERVICE] Email enviado! MessageId:", info.messageId);

    // Em desenvolvimento com Ethereal, logar a URL de preview
    if (process.env.NODE_ENV === "development" && !process.env.SMTP_HOST) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        console.log("\n" + "=".repeat(50));
        console.log("📧 EMAIL DE RECUPERAÇÃO DE SENHA ENVIADO");
        console.log("=".repeat(50));
        console.log("⚠️  ATENÇÃO: Este é um email de TESTE (Ethereal Email)");
        console.log("📬 Em produção, o email será enviado de verdade");
        console.log("");
        console.log("🔗 PREVIEW URL (clique para ver o email):");
        console.log(previewUrl);
        console.log("");
        console.log("💡 Dica: Copie e cole esta URL no navegador para ver");
        console.log("   como o email ficará para o usuário.");
        console.log("=".repeat(50) + "\n");
      } else {
        console.log(
          "⚠️  Não foi possível obter a URL de preview do Ethereal Email"
        );
      }
    } else if (process.env.SMTP_HOST) {
      console.log("✅ Email enviado via SMTP configurado");
    }

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error("\n❌ ERRO AO ENVIAR EMAIL:");
    console.error(
      "Tipo do erro:",
      error instanceof Error ? error.constructor.name : typeof error
    );
    console.error(
      "Mensagem:",
      error instanceof Error ? error.message : String(error)
    );
    if (error instanceof Error && error.stack) {
      console.error("Stack trace:", error.stack);
    }
    console.error("");
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    };
  }
};
