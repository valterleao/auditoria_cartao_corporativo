import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  AlertTriangle, 
  Search, 
  Filter,
  CheckCircle2,
  XCircle
} from "lucide-react";

export default function Alerts() {
  const alerts = [
    {
      id: 1,
      ruleId: "A1",
      ruleName: "Limite diário excedido",
      portadorHash: "CPF ***123",
      valor: 12500,
      data: "2025-01-15T14:30:00",
      status: "pendente",
      severity: "critical",
      detalhes: "Transação única de R$ 12.500 ultrapassou limite de R$ 5.000",
    },
    {
      id: 2,
      ruleId: "A4",
      ruleName: "Saque em dinheiro",
      portadorHash: "CPF ***456",
      valor: 3000,
      data: "2025-01-14T16:45:00",
      status: "em_analise",
      severity: "high",
      detalhes: "Saque não permitido pela política de cartão corporativo",
    },
    {
      id: 3,
      ruleId: "A3",
      ruleName: "Transação em final de semana",
      portadorHash: "CPF ***789",
      valor: 850,
      data: "2025-01-13T11:20:00",
      status: "pendente",
      severity: "medium",
      detalhes: "Compra realizada em sábado",
    },
    {
      id: 4,
      ruleId: "A5",
      ruleName: "Favorecido não cadastrado",
      portadorHash: "CPF ***234",
      valor: 2300,
      data: "2025-01-12T09:15:00",
      status: "resolvido",
      severity: "medium",
      detalhes: "CNPJ 12.345.678/0001-90 não consta na lista aprovada",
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "resolvido":
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      case "em_analise":
        return <AlertTriangle className="h-4 w-4 text-warning" />;
      default:
        return <XCircle className="h-4 w-4 text-destructive" />;
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">
            Gestão de Alertas
          </h1>
          <p className="mt-1 text-muted-foreground">
            Alertas gerados pelas regras de auditoria contínua
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="py-4">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar por portador, regra ou valor..."
                  className="pl-9"
                />
              </div>
              <Button variant="outline" className="gap-2">
                <Filter className="h-4 w-4" />
                Filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Alert Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-l-4 border-l-destructive">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">15</div>
              <div className="text-sm text-muted-foreground">Alertas Pendentes</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-warning">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">8</div>
              <div className="text-sm text-muted-foreground">Em Análise</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-success">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">42</div>
              <div className="text-sm text-muted-foreground">Resolvidos (Este mês)</div>
            </CardContent>
          </Card>
        </div>

        {/* Alerts List */}
        <div className="space-y-4">
          {alerts.map((alert) => (
            <Card key={alert.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-muted p-2">
                      <AlertTriangle className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">
                        {alert.ruleId} - {alert.ruleName}
                      </CardTitle>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {alert.detalhes}
                      </p>
                    </div>
                  </div>
                  <Badge className={getSeverityColor(alert.severity)}>
                    {alert.severity}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="grid grid-cols-3 gap-6">
                    <div>
                      <div className="text-sm text-muted-foreground">Portador</div>
                      <div className="mt-1 font-medium text-foreground">
                        {alert.portadorHash}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Valor</div>
                      <div className="mt-1 font-medium text-foreground">
                        R$ {alert.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Data/Hora</div>
                      <div className="mt-1 font-medium text-foreground">
                        {new Date(alert.data).toLocaleString("pt-BR")}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(alert.status)}
                    <span className="text-sm font-medium text-foreground capitalize">
                      {alert.status.replace("_", " ")}
                    </span>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="default">
                    Analisar
                  </Button>
                  <Button size="sm" variant="outline">
                    Ver Detalhes
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
}
