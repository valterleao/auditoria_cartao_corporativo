import { Router, Request, Response, NextFunction } from "express";
import { pool } from "../index";
import { sendPasswordResetEmail } from "../services/email";

const router = Router();

interface AuthRequest extends Request {
  userId?: number;
}

// Login endpoint - integrado com banco de dados PostgreSQL
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: "Email e senha são obrigatórios" });
    }

    // Buscar usuário por email ou login_usuario
    const result = await pool.query(
      `SELECT 
        id_usuario, 
        login_usuario, 
        funcao_usuario, 
        senha_usuario, 
        email_usuario,
        status
      FROM transparencia.usuario 
      WHERE email_usuario = $1 OR login_usuario = $1`,
      [email.toLowerCase().trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    const usuario = result.rows[0];

    // Verificar se o usuário está ativo
    if (usuario.status !== "Ativo") {
      console.log(
        "Tentativa de login de usuário bloqueado:",
        usuario.login_usuario
      );
      return res.status(403).json({
        error: "Usuário bloqueado. Entre em contato com o administrador.",
      });
    }

    // Verificar senha usando a função verify_password
    try {
      const verifyResult = await pool.query(
        `SELECT transparencia.verify_password($1, $2) as is_valid`,
        [password, usuario.senha_usuario]
      );

      const isPasswordValid = verifyResult.rows[0]?.is_valid;

      if (!isPasswordValid) {
        console.log("Senha inválida para usuário:", usuario.login_usuario);
        return res.status(401).json({ error: "Credenciais inválidas" });
      }
    } catch (verifyError) {
      console.error("Erro ao verificar senha:", verifyError);
      // Se a função não existir, tentar verificação direta (fallback para desenvolvimento)
      // Em produção, isso não deve acontecer
      if (
        verifyError instanceof Error &&
        verifyError.message.includes("function")
      ) {
        console.error(
          "Função verify_password não encontrada. Execute o script create_function_encrypt_password.sql"
        );
        return res.status(500).json({
          error: "Erro de configuração do servidor. Contate o administrador.",
        });
      }
      throw verifyError;
    }

    // Gerar token simples (em produção, usar JWT)
    const token = `token-${usuario.id_usuario}-${Date.now()}`;

    // Retornar dados do usuário (sem a senha)
    const user = {
      id: usuario.id_usuario,
      login: usuario.login_usuario,
      email: usuario.email_usuario,
      role: usuario.funcao_usuario,
      name: usuario.login_usuario,
    };

    res.json({ token, user });
  } catch (error) {
    console.error("Erro no login:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

// Middleware para verificar se o usuário é Administrador
const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Obter token do header (formato: "Bearer token" ou apenas "token")
    // Também aceita token no body para facilitar
    const authHeader = req.headers.authorization;
    const tokenHeader = req.headers["x-token"];
    const bodyToken = (req.body as { token?: string })?.token;

    let token: string | undefined;
    if (authHeader) {
      token =
        typeof authHeader === "string"
          ? authHeader.replace("Bearer ", "")
          : undefined;
    } else if (tokenHeader) {
      token = typeof tokenHeader === "string" ? tokenHeader : undefined;
    } else if (bodyToken) {
      token = bodyToken;
    }

    if (!token) {
      return res.status(401).json({ error: "Token não fornecido" });
    }

    // Extrair ID do usuário do token (formato: token-{id}-{timestamp})
    const tokenParts = token.split("-");
    if (tokenParts.length < 2) {
      return res.status(401).json({ error: "Token inválido" });
    }

    const userId = parseInt(tokenParts[1]);

    // Buscar usuário e verificar se é Administrador
    const result = await pool.query(
      `SELECT funcao_usuario FROM transparencia.usuario WHERE id_usuario = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Usuário não encontrado" });
    }

    const { funcao_usuario } = result.rows[0];

    if (funcao_usuario !== "Administrador") {
      return res.status(403).json({
        error:
          "Acesso negado. Apenas administradores podem realizar esta ação.",
      });
    }

    req.userId = userId;
    next();
  } catch (error) {
    console.error("Erro ao verificar permissão:", error);
    res.status(500).json({ error: "Erro ao verificar permissão" });
  }
};

// Cadastro de usuário - apenas para Administrador
router.post("/register", requireAdmin, async (req, res) => {
  try {
    const {
      login_usuario,
      email_usuario,
      senha_usuario,
      funcao_usuario,
      status,
    } = req.body || {};

    // Validações
    if (!login_usuario || !email_usuario || !senha_usuario || !funcao_usuario) {
      return res
        .status(400)
        .json({ error: "Todos os campos são obrigatórios" });
    }

    if (senha_usuario.length < 6) {
      return res
        .status(400)
        .json({ error: "A senha deve ter no mínimo 6 caracteres" });
    }

    // Status padrão: Ativo
    const usuarioStatus = status || "Ativo";
    if (usuarioStatus !== "Ativo" && usuarioStatus !== "Bloqueado") {
      return res
        .status(400)
        .json({ error: "Status inválido. Use 'Ativo' ou 'Bloqueado'" });
    }

    // Verificar se login ou email já existem
    const existingUser = await pool.query(
      `SELECT id_usuario FROM transparencia.usuario 
       WHERE login_usuario = $1 OR email_usuario = $2`,
      [login_usuario.toLowerCase().trim(), email_usuario.toLowerCase().trim()]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: "Login ou email já cadastrado" });
    }

    // Criptografar senha e inserir usuário
    const result = await pool.query(
      `INSERT INTO transparencia.usuario (login_usuario, email_usuario, senha_usuario, funcao_usuario, status)
       VALUES ($1, $2, transparencia.encrypt_password($3), $4, $5)
       RETURNING id_usuario, login_usuario, email_usuario, funcao_usuario, status, created_at`,
      [
        login_usuario.toLowerCase().trim(),
        email_usuario.toLowerCase().trim(),
        senha_usuario,
        funcao_usuario,
        usuarioStatus,
      ]
    );

    const novoUsuario = result.rows[0];

    res.status(201).json({
      message: "Usuário cadastrado com sucesso",
      usuario: {
        id: novoUsuario.id_usuario,
        login: novoUsuario.login_usuario,
        email: novoUsuario.email_usuario,
        role: novoUsuario.funcao_usuario,
        status: novoUsuario.status,
        created_at: novoUsuario.created_at,
      },
    });
  } catch (error) {
    console.error("Erro ao cadastrar usuário:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

// Listar usuários - apenas para Administrador
router.get("/users", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        id_usuario, 
        login_usuario, 
        email_usuario, 
        funcao_usuario,
        status,
        created_at,
        updated_at
      FROM transparencia.usuario 
      ORDER BY created_at DESC`
    );

    res.json({
      usuarios: result.rows.map((u) => ({
        id: u.id_usuario,
        login: u.login_usuario,
        email: u.email_usuario,
        role: u.funcao_usuario,
        status: u.status || "Ativo",
        created_at: u.created_at,
        updated_at: u.updated_at,
      })),
    });
  } catch (error) {
    console.error("Erro ao listar usuários:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

// Atualizar usuário - apenas para Administrador
router.put("/users/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { login_usuario, email_usuario, funcao_usuario, status } =
      req.body || {};

    // Validações
    if (!login_usuario || !email_usuario || !funcao_usuario || !status) {
      return res
        .status(400)
        .json({ error: "Todos os campos são obrigatórios" });
    }

    if (status !== "Ativo" && status !== "Bloqueado") {
      return res
        .status(400)
        .json({ error: "Status inválido. Use 'Ativo' ou 'Bloqueado'" });
    }

    // Verificar se o usuário existe
    const userExists = await pool.query(
      `SELECT id_usuario FROM transparencia.usuario WHERE id_usuario = $1`,
      [id]
    );

    if (userExists.rows.length === 0) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    // Verificar se login ou email já existem em outro usuário
    const existingUser = await pool.query(
      `SELECT id_usuario FROM transparencia.usuario 
       WHERE (login_usuario = $1 OR email_usuario = $2) AND id_usuario != $3`,
      [
        login_usuario.toLowerCase().trim(),
        email_usuario.toLowerCase().trim(),
        id,
      ]
    );

    if (existingUser.rows.length > 0) {
      return res
        .status(400)
        .json({ error: "Login ou email já cadastrado para outro usuário" });
    }

    // Atualizar usuário
    const result = await pool.query(
      `UPDATE transparencia.usuario 
       SET login_usuario = $1, 
           email_usuario = $2, 
           funcao_usuario = $3, 
           status = $4,
           updated_at = NOW()
       WHERE id_usuario = $5
       RETURNING id_usuario, login_usuario, email_usuario, funcao_usuario, status, updated_at`,
      [
        login_usuario.toLowerCase().trim(),
        email_usuario.toLowerCase().trim(),
        funcao_usuario,
        status,
        id,
      ]
    );

    const usuarioAtualizado = result.rows[0];

    res.json({
      message: "Usuário atualizado com sucesso",
      usuario: {
        id: usuarioAtualizado.id_usuario,
        login: usuarioAtualizado.login_usuario,
        email: usuarioAtualizado.email_usuario,
        role: usuarioAtualizado.funcao_usuario,
        status: usuarioAtualizado.status,
        updated_at: usuarioAtualizado.updated_at,
      },
    });
  } catch (error) {
    console.error("Erro ao atualizar usuário:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

// Excluir usuário - apenas para Administrador
router.delete("/users/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar se o usuário existe
    const userExists = await pool.query(
      `SELECT id_usuario, funcao_usuario FROM transparencia.usuario WHERE id_usuario = $1`,
      [id]
    );

    if (userExists.rows.length === 0) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    // Não permitir excluir o próprio administrador
    if (userExists.rows[0].funcao_usuario === "Administrador") {
      return res
        .status(400)
        .json({ error: "Não é possível excluir um usuário Administrador" });
    }

    // Excluir usuário
    await pool.query(
      `DELETE FROM transparencia.usuario WHERE id_usuario = $1`,
      [id]
    );

    res.json({ message: "Usuário excluído com sucesso" });
  } catch (error) {
    console.error("Erro ao excluir usuário:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

// Solicitar recuperação de senha
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body || {};

    if (!email) {
      return res.status(400).json({ error: "Email é obrigatório" });
    }

    // Buscar usuário por email
    const result = await pool.query(
      `SELECT id_usuario, email_usuario, login_usuario, status
       FROM transparencia.usuario 
       WHERE email_usuario = $1 OR login_usuario = $1`,
      [email.toLowerCase().trim()]
    );

    // Sempre retornar sucesso (por segurança, não revelar se o email existe)
    if (result.rows.length === 0) {
      return res.json({
        message:
          "Se o email estiver cadastrado, você receberá instruções para recuperar sua senha.",
      });
    }

    const usuario = result.rows[0];

    // Verificar se o usuário está ativo
    if (usuario.status !== "Ativo") {
      return res.json({
        message:
          "Se o email estiver cadastrado, você receberá instruções para recuperar sua senha.",
      });
    }

    // Gerar token de recuperação (token único e seguro)
    const resetToken = `reset-${
      usuario.id_usuario
    }-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // Token válido por 1 hora

    // Salvar token no banco
    await pool.query(
      `INSERT INTO transparencia.password_reset_token (id_usuario, token, expires_at)
       VALUES ($1, $2, $3)`,
      [usuario.id_usuario, resetToken, expiresAt]
    );

    // Construir URL de reset
    // Garantir que seja HTTP (não HTTPS) e usar a porta correta
    let frontendUrl = process.env.FRONTEND_URL || "http://localhost:8080";
    // Remover qualquer protocolo e garantir que seja HTTP
    frontendUrl = frontendUrl.replace(/^https?:\/\//, "");
    // Garantir que comece com http://
    if (
      !frontendUrl.startsWith("http://") &&
      !frontendUrl.startsWith("https://")
    ) {
      frontendUrl = `http://${frontendUrl}`;
    }
    // Forçar HTTP em desenvolvimento
    if (process.env.NODE_ENV === "development") {
      frontendUrl = frontendUrl.replace(/^https:\/\//, "http://");
    }
    const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

    console.log("URL de reset gerada:", resetUrl);

    console.log("\n=== INICIANDO ENVIO DE EMAIL ===");
    console.log("Email destinatário:", usuario.email_usuario);
    console.log("URL de reset:", resetUrl);
    console.log("SMTP configurado:", !!process.env.SMTP_HOST);

    // Enviar email de recuperação
    let emailResult;
    try {
      emailResult = await sendPasswordResetEmail(
        usuario.email_usuario,
        resetUrl,
        usuario.login_usuario
      );
      console.log("Resultado do envio:", emailResult);
    } catch (error) {
      console.error("ERRO CRÍTICO ao tentar enviar email:", error);
      emailResult = {
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido",
      };
    }

    if (!emailResult.success) {
      console.error("❌ FALHA ao enviar email:", emailResult.error);
      // Mesmo com erro no email, retornar sucesso por segurança
      // Em desenvolvimento, ainda retornar a URL
    } else {
      console.log("✅ Email enviado com sucesso!");
      console.log("MessageId:", emailResult.messageId);
    }

    // Em desenvolvimento, logar a URL para facilitar testes
    if (process.env.NODE_ENV === "development") {
      console.log(
        `\n🔗 Token de recuperação gerado para ${usuario.email_usuario}`
      );
      console.log(`URL completa: ${resetUrl}`);

      if (emailResult.success && emailResult.messageId) {
        console.log(
          "✅ Email enviado com sucesso. MessageId:",
          emailResult.messageId
        );
      } else {
        console.log("⚠️ Email não foi enviado. Verifique os logs acima.");
        console.log(
          "Em desenvolvimento, você pode usar a URL acima diretamente."
        );
      }
    }
    console.log("=== FIM DO ENVIO DE EMAIL ===\n");

    // Em desenvolvimento, sempre retornar a URL para facilitar testes
    const response: {
      message: string;
      resetUrl?: string;
      emailSent?: boolean;
    } = {
      message:
        "Se o email estiver cadastrado, você receberá instruções para recuperar sua senha.",
    };

    if (process.env.NODE_ENV === "development") {
      response.resetUrl = resetUrl;
      response.emailSent = emailResult.success;

      if (!emailResult.success) {
        console.log(
          "\n⚠️  ATENÇÃO: Email não foi enviado, mas a URL está disponível acima."
        );
        console.log("   Você pode copiar a URL e testar manualmente.\n");
      }
    }

    res.json(response);
  } catch (error) {
    console.error("Erro ao solicitar recuperação de senha:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

// Validar token de recuperação
router.get("/reset-password/validate/:token", async (req, res) => {
  try {
    const { token } = req.params;

    const result = await pool.query(
      `SELECT prt.id, prt.id_usuario, prt.expires_at, prt.used, u.email_usuario
       FROM transparencia.password_reset_token prt
       JOIN transparencia.usuario u ON prt.id_usuario = u.id_usuario
       WHERE prt.token = $1`,
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Token inválido ou expirado" });
    }

    const tokenData = result.rows[0];

    if (tokenData.used) {
      return res.status(400).json({ error: "Este token já foi utilizado" });
    }

    if (new Date(tokenData.expires_at) < new Date()) {
      return res.status(400).json({ error: "Token expirado" });
    }

    res.json({
      valid: true,
      email: tokenData.email_usuario,
    });
  } catch (error) {
    console.error("Erro ao validar token:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

// Alterar senha com token
router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};

    console.log("\n=== ALTERAÇÃO DE SENHA ===");
    console.log(
      "Token recebido:",
      token ? `${token.substring(0, 20)}...` : "não fornecido"
    );

    if (!token || !newPassword) {
      console.log("❌ Erro: Token ou senha não fornecidos");
      return res
        .status(400)
        .json({ error: "Token e nova senha são obrigatórios" });
    }

    if (newPassword.length < 6) {
      console.log("❌ Erro: Senha muito curta");
      return res
        .status(400)
        .json({ error: "A senha deve ter no mínimo 6 caracteres" });
    }

    // Validar token
    console.log("Validando token...");
    const tokenResult = await pool.query(
      `SELECT prt.id, prt.id_usuario, prt.expires_at, prt.used, u.email_usuario
       FROM transparencia.password_reset_token prt
       JOIN transparencia.usuario u ON prt.id_usuario = u.id_usuario
       WHERE prt.token = $1`,
      [token]
    );

    if (tokenResult.rows.length === 0) {
      console.log("❌ Token não encontrado no banco");
      return res.status(404).json({ error: "Token inválido ou expirado" });
    }

    const tokenData = tokenResult.rows[0];
    console.log("Token encontrado para usuário:", tokenData.email_usuario);

    if (tokenData.used) {
      console.log("❌ Token já foi utilizado");
      return res.status(400).json({ error: "Este token já foi utilizado" });
    }

    if (new Date(tokenData.expires_at) < new Date()) {
      console.log("❌ Token expirado");
      return res.status(400).json({ error: "Token expirado" });
    }

    console.log("✅ Token válido. Atualizando senha...");

    // Atualizar senha do usuário
    await pool.query(
      `UPDATE transparencia.usuario 
       SET senha_usuario = transparencia.encrypt_password($1),
           updated_at = NOW()
       WHERE id_usuario = $2`,
      [newPassword, tokenData.id_usuario]
    );

    console.log("✅ Senha atualizada no banco");

    // Marcar token como usado
    await pool.query(
      `UPDATE transparencia.password_reset_token 
       SET used = TRUE 
       WHERE id = $1`,
      [tokenData.id]
    );

    console.log("✅ Token marcado como usado");
    console.log("=== SENHA ALTERADA COM SUCESSO ===\n");

    res.json({ message: "Senha alterada com sucesso" });
  } catch (error) {
    console.error("❌ ERRO ao alterar senha:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

export default router;
