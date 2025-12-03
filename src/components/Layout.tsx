import { ReactNode, useMemo, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  LayoutDashboard,
  AlertTriangle,
  FileSearch,
  Settings,
  CreditCard,
  Wallet,
  LogOut,
} from "lucide-react";

interface LayoutProps {
  children: ReactNode;
}

const allNavigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Alertas", href: "/alerts", icon: AlertTriangle },
  { name: "Transações", href: "/transactions", icon: CreditCard },
  { name: "Análises", href: "/analysis", icon: FileSearch },
  { name: "Configurações", href: "/settings", icon: Settings },
];

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    // Limpar dados de autenticação
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    // Redirecionar para a página de login
    navigate("/login");
  };

  // Filtrar navegação baseado no role do usuário
  const navigation = useMemo(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr)
      return allNavigation.filter((item) => item.name !== "Configurações");

    try {
      const user = JSON.parse(userStr);
      const userRole = user.role || user.funcao_usuario;

      // Apenas Administrador e Auditor Principal podem ver Configurações
      const allowedRoles = ["Administrador", "Auditor Principal"];
      const canAccessSettings = allowedRoles.includes(userRole);

      return canAccessSettings
        ? allNavigation
        : allNavigation.filter((item) => item.name !== "Configurações");
    } catch (error) {
      return allNavigation.filter((item) => item.name !== "Configurações");
    }
  }, []);

  // Obter informações do usuário para exibir no header
  const userInfo = useMemo(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) return { name: "Usuário", role: "Acesso Limitado" };

    try {
      const user = JSON.parse(userStr);
      return {
        name: user.name || user.login || "Usuário",
        role: user.role || user.funcao_usuario || "Usuário",
      };
    } catch (error) {
      return { name: "Usuário", role: "Acesso Limitado" };
    }
  }, []);

  // Estado para data e hora atual
  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  // Atualizar data e hora a cada segundo
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header 
        className="sticky top-0 z-50 w-full border-b border-[#003D99]/20 shadow-sm"
        style={{ backgroundColor: '#003D99' }}
      >
        <div className="flex h-28 items-center px-6">
          <div className="flex items-center gap-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-white/20 backdrop-blur-sm">
              <Wallet className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold text-white">
                Cartão Corporativo
              </h1>
              <p className="text-base text-white/90">
                Auditoria Contínua
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-5">
            <div className="text-right">
              <p className="text-lg font-semibold text-white">
                {userInfo.name}
              </p>
              <p className="text-sm text-white/90">
                {userInfo.role}
              </p>
              <p className="text-sm text-white/80">
                {format(currentDateTime, "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="fixed inset-y-0 left-0 top-28 z-40 w-64 border-r border-border bg-sidebar">
          <nav className="space-y-1 p-4">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
            {/* Opção Sair */}
            <button
              onClick={handleLogout}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <LogOut className="h-5 w-5" />
              Sair
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="ml-64 flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
