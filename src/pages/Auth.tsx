import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CreditCard,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const loginSchema = z.object({
  email: z.string().min(1, "Email ou login é obrigatório").trim(),
  password: z.string().min(1, "Senha é obrigatória"),
});

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showBlockedDialog, setShowBlockedDialog] = useState(false);
  const [showForgotPasswordDialog, setShowForgotPasswordDialog] =
    useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [showEmailSentDialog, setShowEmailSentDialog] = useState(false);
  const [resetUrl, setResetUrl] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Redirecionar se já estiver autenticado
  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");

    if (token && user) {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("login-email") as string;
    const password = formData.get("login-password") as string;

    try {
      // Validate input
      loginSchema.parse({ email, password });

      // Fazer requisição para a API
      const apiBase =
        (
          import.meta as unknown as ImportMeta & {
            env: { VITE_API_BASE?: string };
          }
        ).env.VITE_API_BASE || "http://localhost:4000";

      const response = await fetch(`${apiBase}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Verificar se é erro de usuário bloqueado
        if (response.status === 403 && data.error?.includes("bloqueado")) {
          setShowBlockedDialog(true);
          setIsLoading(false);
          return;
        }
        throw new Error(data.error || "Erro ao fazer login");
      }

      // Salvar token e dados do usuário no localStorage
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      toast({
        title: "Login realizado!",
        description: "Bem-vindo ao Auditoria Cartão Corporativo",
      });

      // Redirecionar para o dashboard
      navigate("/");
    } catch (error) {
      let errorMessage = "Verifique suas credenciais";

      if (error instanceof TypeError && error.message.includes("fetch")) {
        errorMessage =
          "Não foi possível conectar ao servidor. Verifique se o servidor está rodando.";
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      toast({
        title: "Erro no login",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5 p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-lg">
              <CreditCard className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-3xl font-bold font-display text-foreground">
            Cartão Corporativo
          </h1>
          <p className="mt-2 text-muted-foreground">
            Sistema de Auditoria Contínua de Cartões Corporativos
          </p>
        </div>

        {/* Login Card */}
        <Card>
          <CardHeader>
            <CardTitle>Acesso ao Sistema</CardTitle>
            <CardDescription>
              Entre com suas credenciais para acessar o sistema
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">Email ou Login</Label>
                <Input
                  id="login-email"
                  name="login-email"
                  type="text"
                  placeholder="seu.email@empresa.com ou seu_login"
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-password">Senha</Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    name="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••"
                    required
                    disabled={isLoading}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    disabled={isLoading}
                    aria-label={
                      showPassword ? "Ocultar senha" : "Mostrar senha"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowForgotPasswordDialog(true)}
                  className="text-sm text-primary hover:underline"
                  disabled={isLoading}
                >
                  Esqueceu a Senha?
                </button>
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Entrar
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>

      {/* Dialog de Usuário Bloqueado */}
      <Dialog open={showBlockedDialog} onOpenChange={setShowBlockedDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
                <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <DialogTitle className="text-xl">Usuário Bloqueado!</DialogTitle>
            </div>
            <DialogDescription className="pt-4 text-base">
              Solicite ao Administrador do sistema o seu desbloqueio.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => setShowBlockedDialog(false)}
              className="w-full"
            >
              Entendi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de Esqueceu a Senha */}
      <Dialog
        open={showForgotPasswordDialog}
        onOpenChange={setShowForgotPasswordDialog}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Recuperação de Senha</DialogTitle>
            <DialogDescription>
              Informe seu email ou login para receber instruções de recuperação
              de senha.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSendingEmail(true);

              try {
                const apiBase =
                  (
                    import.meta as unknown as ImportMeta & {
                      env: { VITE_API_BASE?: string };
                    }
                  ).env.VITE_API_BASE || "http://localhost:4000";

                const response = await fetch(
                  `${apiBase}/api/auth/forgot-password`,
                  {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ email: forgotPasswordEmail }),
                  }
                );

                const data = await response.json();

                if (!response.ok) {
                  throw new Error(
                    data.error || "Erro ao solicitar recuperação de senha"
                  );
                }

                // Salvar URL de reset (se disponível em desenvolvimento)
                setResetUrl(data.resetUrl || null);

                // Log para debug
                if (data.resetUrl) {
                  console.log("URL de recuperação recebida:", data.resetUrl);
                }
                if (data.emailSent === false) {
                  console.warn(
                    "Email não foi enviado, mas URL está disponível"
                  );
                }

                // Fechar dialog de solicitação e abrir dialog de sucesso
                setShowForgotPasswordDialog(false);
                setForgotPasswordEmail("");
                setShowEmailSentDialog(true);
              } catch (error) {
                toast({
                  title: "Erro",
                  description:
                    error instanceof Error ? error.message : "Tente novamente",
                  variant: "destructive",
                });
              } finally {
                setSendingEmail(false);
              }
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="forgot-email">Email ou Login</Label>
              <Input
                id="forgot-email"
                type="text"
                value={forgotPasswordEmail}
                onChange={(e) => setForgotPasswordEmail(e.target.value)}
                placeholder="seu.email@empresa.com ou seu_login"
                required
                disabled={sendingEmail}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForgotPasswordDialog(false);
                  setForgotPasswordEmail("");
                }}
                disabled={sendingEmail}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={sendingEmail}>
                {sendingEmail && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Enviar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog de Email Enviado */}
      <Dialog open={showEmailSentDialog} onOpenChange={setShowEmailSentDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
                <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <DialogTitle className="text-xl">Email Enviado!</DialogTitle>
            </div>
            <DialogDescription className="pt-4 text-base">
              Se o email estiver cadastrado, você receberá instruções para
              recuperar sua senha.
              {resetUrl && (
                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <p className="text-sm font-medium mb-2">
                    URL de Recuperação (Desenvolvimento):
                  </p>
                  <p className="text-xs break-all text-muted-foreground">
                    {resetUrl}
                  </p>
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => {
                setShowEmailSentDialog(false);
                setResetUrl(null);
              }}
              className="w-full"
            >
              Entendi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
