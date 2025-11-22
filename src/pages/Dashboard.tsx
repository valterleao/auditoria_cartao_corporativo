import { Layout } from "@/components/Layout";
import { MetricCard } from "@/components/MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  AlertTriangle, 
  DollarSign, 
  CreditCard, 
  TrendingUp,
  Calendar,
  Users
} from "lucide-react";

export default function Dashboard() {
  // Mock data - will be replaced with real data from Lovable Cloud
  const recentAlerts = [
    {
      id: "A1",
      title: "Transação acima do limite diário",
      portador: "CPF ***123",
      valor: "R$ 12.500,00",
      data: "2025-01-15",
      severity: "critical",
    },
    {
      id: "A4",
      title: "Saque em dinheiro detectado",
      portador: "CPF ***456",
      valor: "R$ 3.000,00",
      data: "2025-01-14",
      severity: "high",
    },
    {
      id: "A3",
      title: "Transação em final de semana",
      portador: "CPF ***789",
      valor: "R$ 850,00",
      data: "2025-01-13",
      severity: "medium",
    },
  ];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-destructive text-destructive-foreground";
      case "high":
        return "bg-warning text-warning-foreground";
      case "medium":
        return "bg-accent text-accent-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">
            Dashboard de Auditoria
          </h1>
          <p className="mt-1 text-muted-foreground">
            Visão geral das transações e alertas do período
          </p>
        </div>

        {/* Date Filter */}
        <Card>
          <CardContent className="flex items-center gap-4 py-4">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">Período:</span>
              <Badge variant="outline" className="font-normal">
                Janeiro 2025
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Metrics Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total de Transações"
            value="1.247"
            change={{ value: 12, trend: "up" }}
            icon={<CreditCard className="h-5 w-5" />}
          />
          <MetricCard
            title="Valor Total"
            value="R$ 2,3M"
            change={{ value: 8, trend: "up" }}
            icon={<DollarSign className="h-5 w-5" />}
          />
          <MetricCard
            title="Alertas Ativos"
            value="23"
            variant="alert"
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <MetricCard
            title="Portadores Ativos"
            value="87"
            change={{ value: 3, trend: "down" }}
            icon={<Users className="h-5 w-5" />}
          />
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-accent" />
                Volume de Transações por Dia
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                Gráfico de linha será implementado aqui
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Distribuição de Alertas por Tipo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { rule: "A1 - Limite diário excedido", count: 8, color: "bg-destructive" },
                  { rule: "A2 - Limite mensal excedido", count: 5, color: "bg-warning" },
                  { rule: "A3 - Transação em fim de semana", count: 6, color: "bg-accent" },
                  { rule: "A4 - Saque em dinheiro", count: 4, color: "bg-destructive" },
                ].map((item) => (
                  <div key={item.rule} className="flex items-center gap-3">
                    <div className={`h-3 w-3 rounded-full ${item.color}`} />
                    <span className="flex-1 text-sm text-foreground">{item.rule}</span>
                    <span className="text-sm font-medium text-foreground">{item.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Alerts Table */}
        <Card>
          <CardHeader>
            <CardTitle>Alertas Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Regra
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Descrição
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Portador
                    </th>
                    <th className="pb-3 text-right text-sm font-medium text-muted-foreground">
                      Valor
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Data
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Severidade
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentAlerts.map((alert) => (
                    <tr key={alert.id} className="border-b border-border last:border-0">
                      <td className="py-4 text-sm font-medium text-foreground">
                        {alert.id}
                      </td>
                      <td className="py-4 text-sm text-foreground">{alert.title}</td>
                      <td className="py-4 text-sm text-muted-foreground">
                        {alert.portador}
                      </td>
                      <td className="py-4 text-right text-sm font-medium text-foreground">
                        {alert.valor}
                      </td>
                      <td className="py-4 text-sm text-muted-foreground">{alert.data}</td>
                      <td className="py-4">
                        <Badge className={getSeverityColor(alert.severity)}>
                          {alert.severity}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
