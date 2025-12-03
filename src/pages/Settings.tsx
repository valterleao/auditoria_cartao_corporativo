import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Settings as SettingsIcon,
  Bell,
  Shield,
  UserPlus,
  Loader2,
  Users,
  MoreVertical,
  Plus,
  Edit,
  Trash2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Usuario {
  id: number;
  login: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
  updated_at?: string;
}

export default function Settings() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [selectedUsuario, setSelectedUsuario] = useState<Usuario | null>(null);
  const [formData, setFormData] = useState({
    login_usuario: "",
    email_usuario: "",
    senha_usuario: "",
    confirmar_senha: "",
    funcao_usuario: "",
    status: "Ativo",
  });
  const { toast } = useToast();

  useEffect(() => {
    // Verificar se o usuário é Administrador
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        const userRole = user.role || user.funcao_usuario;
        setIsAdmin(userRole === "Administrador");

        // Se for admin, carregar lista de usuários
        if (userRole === "Administrador") {
          fetchUsers();
        }
      } catch (error) {
        setIsAdmin(false);
      }
    }
  }, []);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const apiBase =
        (
          import.meta as unknown as ImportMeta & {
            env: { VITE_API_BASE?: string };
          }
        ).env.VITE_API_BASE || "http://localhost:4000";

      const token = localStorage.getItem("token");

      const response = await fetch(`${apiBase}/api/auth/users`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro ao buscar usuários");
      }

      setUsuarios(data.usuarios || []);
    } catch (error) {
      console.error("Erro ao buscar usuários:", error);
      toast({
        title: "Erro",
        description:
          error instanceof Error
            ? error.message
            : "Erro ao carregar lista de usuários",
        variant: "destructive",
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  const openCreateDialog = () => {
    setDialogMode("create");
    setSelectedUsuario(null);
    setFormData({
      login_usuario: "",
      email_usuario: "",
      senha_usuario: "",
      confirmar_senha: "",
      funcao_usuario: "",
      status: "Ativo",
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (usuario: Usuario) => {
    setDialogMode("edit");
    setSelectedUsuario(usuario);
    setFormData({
      login_usuario: usuario.login,
      email_usuario: usuario.email,
      senha_usuario: "",
      confirmar_senha: "",
      funcao_usuario: usuario.role,
      status: usuario.status || "Ativo",
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (usuario: Usuario) => {
    if (
      !confirm(`Tem certeza que deseja excluir o usuário "${usuario.login}"?`)
    ) {
      return;
    }

    setIsLoading(true);
    try {
      const apiBase =
        (
          import.meta as unknown as ImportMeta & {
            env: { VITE_API_BASE?: string };
          }
        ).env.VITE_API_BASE || "http://localhost:4000";

      const token = localStorage.getItem("token");

      const response = await fetch(`${apiBase}/api/auth/users/${usuario.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro ao excluir usuário");
      }

      toast({
        title: "Sucesso!",
        description: "Usuário excluído com sucesso",
      });

      // Recarregar lista de usuários
      fetchUsers();
    } catch (error) {
      toast({
        title: "Erro ao excluir",
        description: error instanceof Error ? error.message : "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Validações
    if (
      !formData.login_usuario ||
      !formData.email_usuario ||
      !formData.funcao_usuario ||
      !formData.status
    ) {
      toast({
        title: "Erro",
        description: "Todos os campos são obrigatórios",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Validação de senha apenas para criação
    if (dialogMode === "create") {
      if (!formData.senha_usuario || formData.senha_usuario.length < 6) {
        toast({
          title: "Erro",
          description: "A senha deve ter no mínimo 6 caracteres",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      if (formData.senha_usuario !== formData.confirmar_senha) {
        toast({
          title: "Erro",
          description: "As senhas não coincidem",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
    }

    try {
      const apiBase =
        (
          import.meta as unknown as ImportMeta & {
            env: { VITE_API_BASE?: string };
          }
        ).env.VITE_API_BASE || "http://localhost:4000";

      const token = localStorage.getItem("token");

      let response;
      if (dialogMode === "create") {
        response = await fetch(`${apiBase}/api/auth/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            login_usuario: formData.login_usuario,
            email_usuario: formData.email_usuario,
            senha_usuario: formData.senha_usuario,
            funcao_usuario: formData.funcao_usuario,
            status: formData.status,
          }),
        });
      } else {
        response = await fetch(
          `${apiBase}/api/auth/users/${selectedUsuario?.id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              login_usuario: formData.login_usuario,
              email_usuario: formData.email_usuario,
              funcao_usuario: formData.funcao_usuario,
              status: formData.status,
            }),
          }
        );
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            `Erro ao ${
              dialogMode === "create" ? "cadastrar" : "atualizar"
            } usuário`
        );
      }

      toast({
        title: "Sucesso!",
        description: `Usuário ${
          dialogMode === "create" ? "cadastrado" : "atualizado"
        } com sucesso`,
      });

      // Fechar dialog e limpar formulário
      setIsDialogOpen(false);
      setFormData({
        login_usuario: "",
        email_usuario: "",
        senha_usuario: "",
        confirmar_senha: "",
        funcao_usuario: "",
        status: "Ativo",
      });

      // Recarregar lista de usuários
      fetchUsers();
    } catch (error) {
      toast({
        title: `Erro ao ${dialogMode === "create" ? "cadastrar" : "atualizar"}`,
        description: error instanceof Error ? error.message : "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">
            Configurações do Sistema
          </h1>
          <p className="mt-1 text-muted-foreground">
            Gerencie limites, notificações e controles de acesso
          </p>
        </div>

        {/* Audit Rules Configuration */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <SettingsIcon className="h-5 w-5 text-primary" />
              <CardTitle>Configuração de Limites</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="daily-limit">Limite Diário (R$)</Label>
                <Input id="daily-limit" type="number" defaultValue="5000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="monthly-limit">Limite Mensal (R$)</Label>
                <Input id="monthly-limit" type="number" defaultValue="20000" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Permitir Saques em Dinheiro</Label>
                <p className="text-sm text-muted-foreground">
                  Desabilitar para bloquear operações de saque
                </p>
              </div>
              <Switch />
            </div>
            <Button>Salvar Alterações</Button>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-accent" />
              <CardTitle>Notificações</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Alertas em Tempo Real</Label>
                <p className="text-sm text-muted-foreground">
                  Receba notificações instantâneas de alertas críticos
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Relatório Mensal Automático</Label>
                <p className="text-sm text-muted-foreground">
                  Envio automático de relatório no início de cada mês
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Notificações por Email</Label>
                <p className="text-sm text-muted-foreground">
                  Receber cópia dos alertas por email
                </p>
              </div>
              <Switch />
            </div>
          </CardContent>
        </Card>

        {/* Access Control */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-success" />
              <CardTitle>Controle de Acesso</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div>
                  <div className="font-medium text-foreground">
                    Auditor Principal
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Acesso total ao sistema
                  </p>
                </div>
                <Badge className="bg-success text-success-foreground">
                  Ativo
                </Badge>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div>
                  <div className="font-medium text-foreground">
                    RH - Gestão de Pessoas
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Visualização de alertas
                  </p>
                </div>
                <Badge className="bg-success text-success-foreground">
                  Ativo
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-foreground">
                    Comitê de Auditoria
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Relatórios executivos
                  </p>
                </div>
                <Badge className="bg-success text-success-foreground">
                  Ativo
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lista de Usuários - Apenas para Administrador */}
        {isAdmin && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  <CardTitle>Usuários Cadastrados</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchUsers}
                    disabled={loadingUsers}
                  >
                    {loadingUsers ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Atualizar"
                    )}
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={openCreateDialog}
                    disabled={isLoading}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Incluir
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loadingUsers ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : usuarios.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhum usuário cadastrado
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground">
                          ID
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground">
                          Login
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground">
                          Email
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground">
                          Função
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground">
                          Status
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground">
                          Data de Cadastro
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-foreground">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {usuarios.map((usuario) => (
                        <tr
                          key={usuario.id}
                          className="border-b border-border hover:bg-muted/50 transition-colors"
                        >
                          <td className="py-3 px-4 text-sm text-foreground">
                            {usuario.id}
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground">
                            {usuario.login}
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground">
                            {usuario.email}
                          </td>
                          <td className="py-3 px-4">
                            <Badge
                              variant={
                                usuario.role === "Administrador"
                                  ? "default"
                                  : usuario.role === "Auditor Principal"
                                  ? "secondary"
                                  : "outline"
                              }
                            >
                              {usuario.role}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <Badge
                              className={
                                usuario.status === "Ativo"
                                  ? "bg-green-500 hover:bg-green-600 text-white"
                                  : "bg-red-500 hover:bg-red-600 text-white"
                              }
                            >
                              {usuario.status || "Ativo"}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-sm text-muted-foreground">
                            {usuario.created_at
                              ? format(
                                  new Date(usuario.created_at),
                                  "dd/MM/yyyy HH:mm",
                                  { locale: ptBR }
                                )
                              : "—"}
                          </td>
                          <td className="py-3 px-4">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => openEditDialog(usuario)}
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  Alterar
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDelete(usuario)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Excluir
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Dialog de Cadastro/Edição de Usuário */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {dialogMode === "create"
                  ? "Cadastrar Usuário"
                  : "Alterar Usuário"}
              </DialogTitle>
              <DialogDescription>
                {dialogMode === "create"
                  ? "Preencha os dados para cadastrar um novo usuário"
                  : "Altere os dados do usuário"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="dialog-login_usuario">
                    Login do Usuário *
                  </Label>
                  <Input
                    id="dialog-login_usuario"
                    value={formData.login_usuario}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        login_usuario: e.target.value,
                      })
                    }
                    placeholder="Digite o login"
                    required
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dialog-email_usuario">Email *</Label>
                  <Input
                    id="dialog-email_usuario"
                    type="email"
                    value={formData.email_usuario}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        email_usuario: e.target.value,
                      })
                    }
                    placeholder="usuario@empresa.com"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              {dialogMode === "create" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="dialog-senha_usuario">Senha *</Label>
                    <Input
                      id="dialog-senha_usuario"
                      type="password"
                      value={formData.senha_usuario}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          senha_usuario: e.target.value,
                        })
                      }
                      placeholder="Mínimo 6 caracteres"
                      required={dialogMode === "create"}
                      disabled={isLoading}
                      minLength={6}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dialog-confirmar_senha">
                      Confirmar Senha *
                    </Label>
                    <Input
                      id="dialog-confirmar_senha"
                      type="password"
                      value={formData.confirmar_senha}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          confirmar_senha: e.target.value,
                        })
                      }
                      placeholder="Digite a senha novamente"
                      required={dialogMode === "create"}
                      disabled={isLoading}
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="dialog-funcao_usuario">
                    Função do Usuário *
                  </Label>
                  <Select
                    value={formData.funcao_usuario}
                    onValueChange={(value) =>
                      setFormData({ ...formData, funcao_usuario: value })
                    }
                    disabled={isLoading}
                  >
                    <SelectTrigger id="dialog-funcao_usuario">
                      <SelectValue placeholder="Selecione a função" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Auditor Principal">
                        Auditor Principal
                      </SelectItem>
                      <SelectItem value="Auditor Interno">
                        Auditor Interno
                      </SelectItem>
                      <SelectItem value="Analista">Analista</SelectItem>
                      <SelectItem value="Visualizador">Visualizador</SelectItem>
                      <SelectItem value="RH - Gestão de Pessoas">
                        RH - Gestão de Pessoas
                      </SelectItem>
                      <SelectItem value="Comitê de Auditoria">
                        Comitê de Auditoria
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dialog-status">Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) =>
                      setFormData({ ...formData, status: value })
                    }
                    disabled={isLoading}
                  >
                    <SelectTrigger id="dialog-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Ativo">Ativo</SelectItem>
                      <SelectItem value="Bloqueado">Bloqueado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  disabled={isLoading}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {dialogMode === "create" ? "Cadastrar" : "Salvar Alterações"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
