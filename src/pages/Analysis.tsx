import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  FileSearch, 
  AlertCircle, 
  CheckCircle2,
  Clock
} from "lucide-react";

export default function Analysis() {
  const testRules = [
    {
      id: "A1",
      name: "Limite diário por portador",
      description: "Transações que ultrapassam R$ 5.000 em 24h",
      limit: "R$ 5.000",
      alerts: 8,
      status: "active",
    },
    {
      id: "A2",
      name: "Limite mensal",
      description: "Soma mensal que excede R$ 20.000",
      limit: "R$ 20.000",
      alerts: 5,
      status: "active",
    },
    {
      id: "A3",
      name: "Transações em finais de semana",
      description: "Compras realizadas em sábados e domingos",
      limit: "—",
      alerts: 6,
      status: "active",
    },
    {
      id: "A4",
      name: "Saques em dinheiro",
      description: "Operações de saque não permitidas pela política",
      limit: "Proibido",
      alerts: 4,
      status: "active",
    },
    {
      id: "A5",
      name: "Favorecido não cadastrado",
      description: "CNPJ/CPF não consta na lista branca",
      limit: "—",
      alerts: 3,
      status: "active",
    },
    {
      id: "A6",
      name: "Múltiplas transações rápidas",
      description: "Mais de 3 transações em 1 hora (mesmo favorecido)",
      limit: ">3 em 1h",
      alerts: 2,
      status: "active",
    },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle2 className="h-5 w-5 text-success" />;
      case "warning":
        return <AlertCircle className="h-5 w-5 text-warning" />;
      default:
        return <Clock className="h-5 w-5 text-muted-foreground" />;
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">
            Programa de Testes
          </h1>
          <p className="mt-1 text-muted-foreground">
            Regras de auditoria contínua e análises automatizadas
          </p>
        </div>

        {/* Summary */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-l-4 border-l-primary">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">6</div>
              <div className="text-sm text-muted-foreground">Regras Ativas</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-warning">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">28</div>
              <div className="text-sm text-muted-foreground">Alertas Gerados (Jan/25)</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-success">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">98.7%</div>
              <div className="text-sm text-muted-foreground">Taxa de Conformidade</div>
            </CardContent>
          </Card>
        </div>

        {/* Test Rules Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {testRules.map((rule) => (
            <Card key={rule.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-primary/10 p-2">
                      <FileSearch className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">
                        {rule.id} - {rule.name}
                      </CardTitle>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {rule.description}
                      </p>
                    </div>
                  </div>
                  {getStatusIcon(rule.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm text-muted-foreground">Limite</div>
                      <div className="mt-1 font-medium text-foreground">{rule.limit}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground">Alertas (Este mês)</div>
                      <div className="mt-1">
                        <Badge 
                          className={
                            rule.alerts > 5 
                              ? "bg-destructive text-destructive-foreground" 
                              : "bg-warning text-warning-foreground"
                          }
                        >
                          {rule.alerts}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <Button className="w-full" variant="outline">
                    Ver Resultados Detalhados
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Historical Analysis */}
        <Card>
          <CardHeader>
            <CardTitle>Análise Histórica - 2025</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Auditoria completa de todas as transações do ano de 2025, conforme determinação do Comitê de Auditoria
            </p>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-3 border-b border-border">
                <span className="text-sm text-foreground">Total de Transações Analisadas</span>
                <span className="font-medium text-foreground">1.247</span>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-border">
                <span className="text-sm text-foreground">Transações com Alertas</span>
                <span className="font-medium text-warning">28</span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-sm text-foreground">Transações Aprovadas</span>
                <span className="font-medium text-success">1.219</span>
              </div>
            </div>
            <Button className="w-full mt-4">
              Gerar Relatório Completo 2025
            </Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
