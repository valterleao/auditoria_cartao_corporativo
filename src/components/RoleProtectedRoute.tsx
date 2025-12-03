import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";

interface RoleProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

export function RoleProtectedRoute({ children, allowedRoles }: RoleProtectedRouteProps) {
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const location = useLocation();

  useEffect(() => {
    // Verificar se há token e usuário no localStorage
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");

    if (!token || !userStr) {
      setIsAuthorized(false);
      return;
    }

    try {
      const user = JSON.parse(userStr);
      const userRole = user.role || user.funcao_usuario;

      // Verificar se o role do usuário está na lista de roles permitidos
      if (allowedRoles.includes(userRole)) {
        setIsAuthorized(true);
      } else {
        setIsAuthorized(false);
      }
    } catch (error) {
      console.error("Erro ao verificar permissão:", error);
      setIsAuthorized(false);
    }
  }, [allowedRoles]);

  // Mostrar loading enquanto verifica autorização
  if (isAuthorized === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Se não estiver autorizado, redirecionar para dashboard
  if (!isAuthorized) {
    return <Navigate to="/" replace />;
  }

  // Se estiver autorizado, renderizar o componente filho
  return <>{children}</>;
}

