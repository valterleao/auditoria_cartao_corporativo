import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Download, Filter } from "lucide-react";

export default function Transactions() {
  const transactions = [
    {
      id: 1,
      cpfPortador: "CPF ***123",
      dataTransacao: "2025-01-15T14:30:00",
      favorecido: "Posto Ipiranga",
      cnpjFavorecido: "CNPJ 33.000.167/****-91",
      valor: 350.00,
      tipo: "Compra",
      status: "aprovado",
    },
    {
      id: 2,
      cpfPortador: "CPF ***456",
      dataTransacao: "2025-01-15T16:45:00",
      favorecido: "ATM Banco Central",
      cnpjFavorecido: "CNPJ 00.000.000/****-00",
      valor: 3000.00,
      tipo: "Saque",
      status: "alerta",
    },
    {
      id: 3,
      cpfPortador: "CPF ***789",
      dataTransacao: "2025-01-13T11:20:00",
      favorecido: "Restaurante Gourmet",
      cnpjFavorecido: "CNPJ 12.345.678/****-90",
      valor: 850.00,
      tipo: "Compra",
      status: "alerta",
    },
    {
      id: 4,
      cpfPortador: "CPF ***234",
      dataTransacao: "2025-01-14T09:15:00",
      favorecido: "Hotel Premium",
      cnpjFavorecido: "CNPJ 98.765.432/****-10",
      valor: 2300.00,
      tipo: "Compra",
      status: "aprovado",
    },
    {
      id: 5,
      cpfPortador: "CPF ***567",
      dataTransacao: "2025-01-12T15:30:00",
      favorecido: "Livraria Tech",
      cnpjFavorecido: "CNPJ 11.222.333/****-44",
      valor: 450.00,
      tipo: "Compra",
      status: "aprovado",
    },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "aprovado":
        return <Badge className="bg-success text-success-foreground">Aprovado</Badge>;
      case "alerta":
        return <Badge className="bg-warning text-warning-foreground">Alerta</Badge>;
      case "rejeitado":
        return <Badge className="bg-destructive text-destructive-foreground">Rejeitado</Badge>;
      default:
        return <Badge variant="outline">Pendente</Badge>;
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold font-display text-foreground">
              Monitoramento de Transações
            </h1>
            <p className="mt-1 text-muted-foreground">
              Visualização completa de todas as operações do cartão corporativo
            </p>
          </div>
          <Button className="gap-2">
            <Download className="h-4 w-4" />
            Exportar
          </Button>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">1.247</div>
              <div className="text-sm text-muted-foreground">Total de Transações</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">R$ 2,3M</div>
              <div className="text-sm text-muted-foreground">Volume Total</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">87</div>
              <div className="text-sm text-muted-foreground">Portadores Ativos</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">R$ 1.845</div>
              <div className="text-sm text-muted-foreground">Ticket Médio</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="py-4">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar por portador, favorecido ou valor..."
                  className="pl-9"
                />
              </div>
              <Button variant="outline" className="gap-2">
                <Filter className="h-4 w-4" />
                Filtros Avançados
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <CardTitle>Últimas Transações</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Data/Hora
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Portador
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Favorecido
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      CNPJ/CPF
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Tipo
                    </th>
                    <th className="pb-3 text-right text-sm font-medium text-muted-foreground">
                      Valor
                    </th>
                    <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                      <td className="py-4 text-sm text-foreground">
                        {new Date(transaction.dataTransacao).toLocaleString("pt-BR")}
                      </td>
                      <td className="py-4 text-sm text-muted-foreground">
                        {transaction.cpfPortador}
                      </td>
                      <td className="py-4 text-sm font-medium text-foreground">
                        {transaction.favorecido}
                      </td>
                      <td className="py-4 text-sm text-muted-foreground">
                        {transaction.cnpjFavorecido}
                      </td>
                      <td className="py-4">
                        <Badge variant="outline">{transaction.tipo}</Badge>
                      </td>
                      <td className="py-4 text-right text-sm font-medium text-foreground">
                        R$ {transaction.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-4">
                        {getStatusBadge(transaction.status)}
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
