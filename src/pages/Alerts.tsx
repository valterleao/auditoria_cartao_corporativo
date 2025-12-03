import { Layout } from "@/components/Layout";
import { PageLayout } from "@/components/PageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  X,
} from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type Alert = {
  id: number;
  id_teste: string;
  title: string;
  portador: string;
  valor: number;
  valor_formatado?: string;
  data: string;
  severity: string;
  status: string;
};

type AlertStats = {
  total: number;
  pendentes: number;
  em_analise: number;
  resolvidos: number;
};

export default function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<{
    status?: string;
    severity?: string;
    id_teste?: string;
  }>({});
  const [stats, setStats] = useState<AlertStats>({
    total: 0,
    pendentes: 0,
    em_analise: 0,
    resolvidos: 0,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const itemsPerPage = 10;
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [analyzeDialogOpen, setAnalyzeDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [alertDetails, setAlertDetails] = useState<{
    id?: number;
    id_teste?: string;
    status?: string;
    data?: string;
    portador?: string;
    valor?: number;
    valor_formatado?: string;
    title?: string;
    tipo_alerta?: string;
    regra?: string;
    dados_transacao?: unknown;
    responsavel?: string | null;
    data_resolucao?: string | null;
    acao_tomada?: string | null;
    transacao?: {
      cpf_portador?: string;
      nome_portador?: string;
      cnpj_favorecido?: string;
      nome_favorecido?: string;
      valor?: number;
      data?: Date;
      tipo?: string;
    };
  } | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState<string>("");
  const [selectedAcaoTomada, setSelectedAcaoTomada] = useState<string>("");
  const [acoesTomadas, setAcoesTomadas] = useState<
    { id: number; nome: string }[]
  >([]);
  const [loadingAcoes, setLoadingAcoes] = useState(false);

  const API_BASE =
    (import.meta as unknown as ImportMeta & { env: { VITE_API_BASE?: string } })
      .env.VITE_API_BASE || "http://localhost:4000";

  // Debounce para busca
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Ler filtros do Dashboard
  const getDashboardFilters = () => {
    try {
      const storedFilters = localStorage.getItem("dashboardFilters");
      if (!storedFilters) return {};
      const parsed = JSON.parse(storedFilters);
      return {
        year: parsed.year as string | undefined,
        month: parsed.month as string | undefined,
        codigo_orgao_superior: parsed.codigo_orgao_superior as
          | string
          | undefined,
        codigo_orgao: parsed.codigo_orgao as string | undefined,
      };
    } catch {
      return {};
    }
  };

  // Buscar alertas
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    const filters = getDashboardFilters();

    const params: string[] = [];
    if (filters.year) {
      params.push(`year=${filters.year}`);
    }
    if (filters.month) {
      params.push(`month=${filters.month}`);
    }
    if (filters.codigo_orgao_superior) {
      params.push(`codigo_orgao_superior=${filters.codigo_orgao_superior}`);
    }
    if (filters.codigo_orgao) {
      params.push(`codigo_orgao=${filters.codigo_orgao}`);
    }
    if (debouncedSearch.trim()) {
      params.push(`q=${encodeURIComponent(debouncedSearch.trim())}`);
    }
    if (advancedFilters.status) {
      params.push(`status=${encodeURIComponent(advancedFilters.status)}`);
    }
    if (advancedFilters.severity) {
      params.push(`severity=${encodeURIComponent(advancedFilters.severity)}`);
    }
    if (advancedFilters.id_teste) {
      params.push(`id_teste=${encodeURIComponent(advancedFilters.id_teste)}`);
    }
    params.push(`page=${currentPage}`);
    params.push(`limit=${itemsPerPage}`);

    const q = params.length ? `?${params.join("&")}` : "";

    // Preparar parâmetros para estatísticas (sem paginação e sem filtro de status)
    const statsParams: string[] = [];
    if (filters.year) {
      statsParams.push(`year=${filters.year}`);
    }
    if (filters.month) {
      statsParams.push(`month=${filters.month}`);
    }
    if (filters.codigo_orgao_superior) {
      statsParams.push(
        `codigo_orgao_superior=${filters.codigo_orgao_superior}`
      );
    }
    if (filters.codigo_orgao) {
      statsParams.push(`codigo_orgao=${filters.codigo_orgao}`);
    }
    if (debouncedSearch.trim()) {
      statsParams.push(`q=${encodeURIComponent(debouncedSearch.trim())}`);
    }
    if (advancedFilters.severity) {
      statsParams.push(
        `severity=${encodeURIComponent(advancedFilters.severity)}`
      );
    }
    if (advancedFilters.id_teste) {
      statsParams.push(
        `id_teste=${encodeURIComponent(advancedFilters.id_teste)}`
      );
    }
    // Adicionar limit=1 para obter apenas o total da paginação
    statsParams.push(`limit=1`);
    const statsQuery = statsParams.length
      ? `?${statsParams.join("&")}`
      : "?limit=1";

    // Buscar alertas e estatísticas separadamente
    Promise.all([
      fetch(`${API_BASE}/api/alerts${q}`),
      // Buscar total de pendentes
      fetch(`${API_BASE}/api/alerts${statsQuery}&status=pendente`).then((r) =>
        r.ok ? r.json() : { pagination: { total: 0 } }
      ),
      // Buscar total de em análise
      fetch(`${API_BASE}/api/alerts${statsQuery}&status=em_analise`).then((r) =>
        r.ok ? r.json() : { pagination: { total: 0 } }
      ),
      // Buscar total de resolvidos
      fetch(`${API_BASE}/api/alerts${statsQuery}&status=resolvido`).then((r) =>
        r.ok ? r.json() : { pagination: { total: 0 } }
      ),
    ])
      .then(([alertsRes, pendentesRes, emAnaliseRes, resolvidosRes]) => {
        if (!alertsRes.ok) throw new Error(`HTTP ${alertsRes.status}`);
        return Promise.all([
          alertsRes.json(),
          pendentesRes,
          emAnaliseRes,
          resolvidosRes,
        ]);
      })
      .then(([data, pendentesData, emAnaliseData, resolvidosData]) => {
        if (mounted) {
          const alertsData = Array.isArray(data) ? data : data.data || [];
          setAlerts(
            alertsData.map((alert: Alert) => ({
              ...alert,
              valor_formatado:
                alert.valor_formatado ||
                `R$ ${(alert.valor || 0).toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`,
            }))
          );

          if (data.pagination) {
            setTotal(data.pagination.total || 0);
            setTotalPages(data.pagination.totalPages || 1);
          }

          // Usar os totais das queries separadas
          const total = data.pagination?.total || 0;
          const pendentes = pendentesData.pagination?.total || 0;
          const em_analise = emAnaliseData.pagination?.total || 0;
          const resolvidos = resolvidosData.pagination?.total || 0;

          setStats({ total, pendentes, em_analise, resolvidos });
        }
      })
      .catch((err) => {
        if (mounted) setError(String(err));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [API_BASE, debouncedSearch, advancedFilters, currentPage, itemsPerPage]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high":
      case "critical":
        return "bg-destructive text-destructive-foreground";
      case "medium":
        return "bg-warning text-warning-foreground";
      case "low":
        return "bg-accent text-accent-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getSeverityLabel = (severity: string) => {
    switch (severity) {
      case "high":
      case "critical":
        return "Alto";
      case "medium":
        return "Médio";
      case "low":
        return "Baixo";
      default:
        return severity;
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

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "resolvido":
        return "Resolvido";
      case "em_analise":
        return "Em Análise";
      case "pendente":
        return "Pendente";
      default:
        return status;
    }
  };

  const clearFilters = () => {
    setAdvancedFilters({});
    setSearchQuery("");
  };

  const hasActiveFilters = () => {
    return (
      searchQuery.trim() !== "" ||
      advancedFilters.status ||
      advancedFilters.severity ||
      advancedFilters.id_teste
    );
  };

  // Resetar para página 1 quando os filtros mudarem
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, advancedFilters]);

  // Função para abrir diálogo de análise
  const handleAnalyze = async (alert: Alert) => {
    setSelectedAlert(alert);
    setNewStatus(alert.status === "pendente" ? "em_analise" : alert.status);
    setSelectedAcaoTomada("");
    setAnalyzeDialogOpen(true);

    // Buscar ações tomadas se ainda não foram carregadas
    if (acoesTomadas.length === 0) {
      setLoadingAcoes(true);
      try {
        const response = await fetch(`${API_BASE}/api/alerts/acoes-tomadas`);
        if (response.ok) {
          const data = await response.json();
          console.log("Ações tomadas recebidas:", data);
          if (Array.isArray(data)) {
            if (data.length > 0) {
              setAcoesTomadas(data);
            } else {
              console.warn("API retornou array vazio");
              setAcoesTomadas([]);
            }
          } else {
            console.error("Resposta da API não é um array:", data);
            setAcoesTomadas([]);
          }
        } else {
          const errorText = await response.text();
          console.error(
            "Erro ao buscar ações tomadas:",
            response.status,
            errorText
          );
        }
      } catch (error) {
        console.error("Error fetching acoes-tomadas:", error);
      } finally {
        setLoadingAcoes(false);
      }
    }
  };

  // Função para atualizar status do alerta
  const handleUpdateStatus = async () => {
    if (!selectedAlert || !newStatus) return;

    // Se status for resolvido, validar ação tomada
    if (newStatus === "resolvido" && !selectedAcaoTomada) {
      setError("Por favor, selecione uma ação tomada");
      return;
    }

    setUpdatingStatus(true);
    try {
      // Buscar nome do usuário logado
      const userStr = localStorage.getItem("user");
      let responsavel = "";
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          responsavel = user.name || user.login || "";
        } catch (e) {
          console.error("Error parsing user:", e);
        }
      }

      const body: {
        status: string;
        responsavel?: string;
        acao_tomada?: string;
      } = { status: newStatus };

      if (newStatus === "resolvido") {
        body.responsavel = responsavel;
        body.acao_tomada = selectedAcaoTomada;
      } else if (newStatus === "em_analise") {
        // Quando status for em_analise, também enviar responsavel
        body.responsavel = responsavel;
      }

      const response = await fetch(
        `${API_BASE}/api/alerts/${selectedAlert.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      // Atualizar o alerta na lista
      setAlerts((prev) => {
        const updated = prev.map((a) =>
          a.id === selectedAlert.id ? { ...a, status: newStatus } : a
        );

        // Recalcular estatísticas com os dados atualizados
        const pendentes = updated.filter((a) => a.status === "pendente").length;
        const em_analise = updated.filter(
          (a) => a.status === "em_analise"
        ).length;
        const resolvidos = updated.filter(
          (a) => a.status === "resolvido"
        ).length;
        setStats((prev) => ({
          ...prev,
          pendentes,
          em_analise,
          resolvidos,
        }));

        return updated;
      });

      setAnalyzeDialogOpen(false);
      setSelectedAlert(null);
      setNewStatus("");
      setSelectedAcaoTomada("");
      setError(null);
    } catch (err) {
      setError(String(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Função para buscar detalhes do alerta
  const handleViewDetails = async (alert: Alert) => {
    setSelectedAlert(alert);
    setDetailsDialogOpen(true);
    setLoadingDetails(true);
    setAlertDetails(null);

    try {
      const response = await fetch(`${API_BASE}/api/alerts/${alert.id}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      setAlertDetails(data);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoadingDetails(false);
    }
  };

  return (
    <Layout>
      <PageLayout
        title="Gestão de Alertas"
        description="Alertas gerados pelas regras de auditoria contínua"
      >
        {/* Filters */}
        <Card>
          <CardContent className="py-4">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar por portador, regra ou valor..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Filter className="h-4 w-4" />
                    Filtros
                    {hasActiveFilters() && (
                      <Badge
                        variant="secondary"
                        className="ml-1 h-5 w-5 rounded-full p-0 text-xs"
                      >
                        !
                      </Badge>
                    )}
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Filtros Avançados</DialogTitle>
                    <DialogDescription>
                      Configure filtros específicos para refinar sua busca de
                      alertas
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="status">Status</Label>
                      <Select
                        value={advancedFilters.status || "all"}
                        onValueChange={(value) =>
                          setAdvancedFilters({
                            ...advancedFilters,
                            status: value === "all" ? undefined : value,
                          })
                        }
                      >
                        <SelectTrigger id="status">
                          <SelectValue placeholder="Todos os status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos os status</SelectItem>
                          <SelectItem value="pendente">Pendente</SelectItem>
                          <SelectItem value="em_analise">Em Análise</SelectItem>
                          <SelectItem value="resolvido">Resolvido</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="severity">Severidade</Label>
                      <Select
                        value={advancedFilters.severity || "all"}
                        onValueChange={(value) =>
                          setAdvancedFilters({
                            ...advancedFilters,
                            severity: value === "all" ? undefined : value,
                          })
                        }
                      >
                        <SelectTrigger id="severity">
                          <SelectValue placeholder="Todas as severidades" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">
                            Todas as severidades
                          </SelectItem>
                          <SelectItem value="high">Alto</SelectItem>
                          <SelectItem value="medium">Médio</SelectItem>
                          <SelectItem value="low">Baixo</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="id_teste">Tipo de Regra</Label>
                      <Select
                        value={advancedFilters.id_teste || "all"}
                        onValueChange={(value) =>
                          setAdvancedFilters({
                            ...advancedFilters,
                            id_teste: value === "all" ? undefined : value,
                          })
                        }
                      >
                        <SelectTrigger id="id_teste">
                          <SelectValue placeholder="Todas as regras" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todas as regras</SelectItem>
                          <SelectItem value="A1">A1 - Limite diário</SelectItem>
                          <SelectItem value="A2">A2 - Limite mensal</SelectItem>
                          <SelectItem value="A3">
                            A3 - Final de semana
                          </SelectItem>
                          <SelectItem value="A4">
                            A4 - Saque em dinheiro
                          </SelectItem>
                          <SelectItem value="A5">
                            A5 - Favorecido não cadastrado
                          </SelectItem>
                          <SelectItem value="A6">
                            A6 - Múltiplas transações rápidas
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={clearFilters}
                      disabled={!hasActiveFilters()}
                    >
                      Limpar Filtros
                    </Button>
                    <Button onClick={() => setFiltersOpen(false)}>
                      Aplicar Filtros
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
            {hasActiveFilters() && (
              <div className="mt-4 flex flex-wrap gap-2">
                {searchQuery && (
                  <Badge variant="secondary" className="gap-1">
                    Busca: {searchQuery}
                    <button
                      onClick={() => setSearchQuery("")}
                      className="ml-1 rounded-full hover:bg-muted"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                )}
                {advancedFilters.status && (
                  <Badge variant="secondary" className="gap-1">
                    Status: {getStatusLabel(advancedFilters.status)}
                    <button
                      onClick={() =>
                        setAdvancedFilters({
                          ...advancedFilters,
                          status: undefined,
                        })
                      }
                      className="ml-1 rounded-full hover:bg-muted"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                )}
                {advancedFilters.severity && (
                  <Badge variant="secondary" className="gap-1">
                    Severidade: {getSeverityLabel(advancedFilters.severity)}
                    <button
                      onClick={() =>
                        setAdvancedFilters({
                          ...advancedFilters,
                          severity: undefined,
                        })
                      }
                      className="ml-1 rounded-full hover:bg-muted"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                )}
                {advancedFilters.id_teste && (
                  <Badge variant="secondary" className="gap-1">
                    Regra: {advancedFilters.id_teste}
                    <button
                      onClick={() =>
                        setAdvancedFilters({
                          ...advancedFilters,
                          id_teste: undefined,
                        })
                      }
                      className="ml-1 rounded-full hover:bg-muted"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {error && (
          <Card>
            <CardContent className="text-destructive">
              Erro: {error}
            </CardContent>
          </Card>
        )}

        {/* Alert Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="border-l-4 border-l-primary">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loading ? "..." : stats.total.toLocaleString("pt-BR")}
              </div>
              <div className="text-sm text-muted-foreground">
                Total de Alertas
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-destructive">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loading ? "..." : stats.pendentes}
              </div>
              <div className="text-sm text-muted-foreground">
                Alertas Pendentes
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-warning">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loading ? "..." : stats.em_analise}
              </div>
              <div className="text-sm text-muted-foreground">Em Análise</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-success">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loading ? "..." : stats.resolvidos}
              </div>
              <div className="text-sm text-muted-foreground">
                Resolvidos (Este mês)
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Alerts List */}
        {loading ? (
          <Card>
            <CardContent className="py-8">
              <div className="flex items-center justify-center">
                <div className="text-sm text-muted-foreground">
                  Carregando alertas...
                </div>
              </div>
            </CardContent>
          </Card>
        ) : alerts.length === 0 ? (
          <Card>
            <CardContent className="py-8">
              <div className="flex items-center justify-center">
                <div className="text-sm text-muted-foreground">
                  Nenhum alerta encontrado.
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <Card
                key={alert.id}
                className="hover:shadow-md transition-shadow"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-muted p-2">
                        <AlertTriangle className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">
                          {alert.id_teste} - {alert.title}
                        </CardTitle>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {alert.title}
                        </p>
                      </div>
                    </div>
                    <Badge className={getSeverityColor(alert.severity)}>
                      {getSeverityLabel(alert.severity)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="grid grid-cols-3 gap-6">
                      <div>
                        <div className="text-sm text-muted-foreground">
                          Portador
                        </div>
                        <div className="mt-1 font-medium text-foreground">
                          {alert.portador || "—"}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">
                          Valor
                        </div>
                        <div className="mt-1 font-medium text-foreground">
                          {alert.valor_formatado ||
                            `R$ ${(alert.valor || 0).toLocaleString("pt-BR", {
                              minimumFractionDigits: 2,
                            })}`}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">
                          Data/Hora
                        </div>
                        <div className="mt-1 font-medium text-foreground">
                          {alert.data
                            ? format(new Date(alert.data), "dd/MM/yyyy HH:mm", {
                                locale: ptBR,
                              })
                            : "—"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(alert.status)}
                      <span className="text-sm font-medium text-foreground">
                        {getStatusLabel(alert.status)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleAnalyze(alert)}
                    >
                      Analisar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewDetails(alert)}
                    >
                      Ver Detalhes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <Card>
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Página {currentPage} de {totalPages} • Total: {total} alertas
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(1, prev - 1))
                    }
                    disabled={currentPage === 1}
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    disabled={currentPage === totalPages}
                  >
                    Próxima
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dialog de Análise */}
        <Dialog open={analyzeDialogOpen} onOpenChange={setAnalyzeDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Analisar Alerta</DialogTitle>
              <DialogDescription>
                Altere o status do alerta para acompanhar sua análise
              </DialogDescription>
            </DialogHeader>
            {selectedAlert && (
              <div className="space-y-4 py-4">
                <div>
                  <div className="text-sm font-medium text-foreground mb-2">
                    Alerta: {selectedAlert.id_teste} - {selectedAlert.title}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Status atual: {getStatusLabel(selectedAlert.status)}
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="newStatus">Novo Status</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger id="newStatus">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pendente">Pendente</SelectItem>
                      <SelectItem value="em_analise">Em Análise</SelectItem>
                      <SelectItem value="resolvido">Resolvido</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Formulário de ação tomada - aparece apenas quando status for "resolvido" */}
                {newStatus === "resolvido" && (
                  <div className="grid gap-2 border-t pt-4 mt-4">
                    <Label htmlFor="acaoTomada">
                      Ação Tomada <span className="text-destructive">*</span>
                    </Label>
                    {loadingAcoes ? (
                      <div className="text-sm text-muted-foreground">
                        Carregando ações...
                      </div>
                    ) : (
                      <Select
                        value={selectedAcaoTomada}
                        onValueChange={setSelectedAcaoTomada}
                      >
                        <SelectTrigger id="acaoTomada">
                          <SelectValue placeholder="Selecione uma ação tomada" />
                        </SelectTrigger>
                        <SelectContent>
                          {acoesTomadas.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              Nenhuma ação encontrada
                            </div>
                          ) : (
                            acoesTomadas.map((acao) => (
                              <SelectItem key={acao.id} value={acao.nome}>
                                {acao.nome}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Selecione a ação que foi tomada para resolver este alerta
                    </p>
                  </div>
                )}
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setAnalyzeDialogOpen(false);
                  setSelectedAlert(null);
                  setNewStatus("");
                  setSelectedAcaoTomada("");
                }}
                disabled={updatingStatus}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleUpdateStatus}
                disabled={
                  updatingStatus ||
                  !newStatus ||
                  newStatus === selectedAlert?.status ||
                  (newStatus === "resolvido" && !selectedAcaoTomada)
                }
              >
                {updatingStatus ? "Atualizando..." : "Atualizar Status"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog de Detalhes */}
        <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Detalhes do Alerta {selectedAlert?.id_teste}
              </DialogTitle>
              <DialogDescription>
                Informações completas sobre o alerta
              </DialogDescription>
            </DialogHeader>
            {loadingDetails ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">
                  Carregando detalhes...
                </div>
              </div>
            ) : alertDetails ? (
              <div className="space-y-4 py-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label className="text-sm text-muted-foreground">
                      ID do Alerta
                    </Label>
                    <div className="mt-1 font-medium">{alertDetails.id}</div>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">
                      Tipo de Regra
                    </Label>
                    <div className="mt-1 font-medium">
                      {alertDetails.id_teste} -{" "}
                      {alertDetails.tipo_alerta || "—"}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">
                      Status
                    </Label>
                    <div className="mt-1">
                      <Badge
                        className={getSeverityColor(
                          selectedAlert?.severity || "medium"
                        )}
                      >
                        {getStatusLabel(alertDetails.status)}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">
                      Data
                    </Label>
                    <div className="mt-1 font-medium">
                      {alertDetails.data
                        ? format(
                            new Date(alertDetails.data),
                            "dd/MM/yyyy HH:mm",
                            {
                              locale: ptBR,
                            }
                          )
                        : "—"}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">
                      Portador
                    </Label>
                    <div className="mt-1 font-medium">
                      {alertDetails.portador || "—"}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">
                      Valor
                    </Label>
                    <div className="mt-1 font-medium">
                      {alertDetails.valor_formatado ||
                        `R$ ${(alertDetails.valor || 0).toLocaleString(
                          "pt-BR",
                          {
                            minimumFractionDigits: 2,
                          }
                        )}`}
                    </div>
                  </div>
                </div>

                {alertDetails.regra && (
                  <div>
                    <Label className="text-sm text-muted-foreground">
                      Regra
                    </Label>
                    <div className="mt-1 text-sm">{alertDetails.regra}</div>
                  </div>
                )}

                {alertDetails.transacao && (
                  <div className="border-t pt-4">
                    <h4 className="font-medium mb-3">
                      Informações da Transação
                    </h4>
                    <div className="grid gap-3 md:grid-cols-2">
                      {alertDetails.transacao.nome_portador && (
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Nome do Portador
                          </Label>
                          <div className="mt-1 text-sm">
                            {alertDetails.transacao.nome_portador}
                          </div>
                        </div>
                      )}
                      {alertDetails.transacao.cpf_portador && (
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            CPF do Portador
                          </Label>
                          <div className="mt-1 text-sm">
                            {alertDetails.transacao.cpf_portador}
                          </div>
                        </div>
                      )}
                      {alertDetails.transacao.nome_favorecido && (
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Favorecido
                          </Label>
                          <div className="mt-1 text-sm">
                            {alertDetails.transacao.nome_favorecido}
                          </div>
                        </div>
                      )}
                      {alertDetails.transacao.cnpj_favorecido && (
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            CNPJ/CPF Favorecido
                          </Label>
                          <div className="mt-1 text-sm">
                            {alertDetails.transacao.cnpj_favorecido}
                          </div>
                        </div>
                      )}
                      {alertDetails.transacao.tipo && (
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Tipo de Transação
                          </Label>
                          <div className="mt-1 text-sm">
                            {alertDetails.transacao.tipo}
                          </div>
                        </div>
                      )}
                      {alertDetails.transacao.data && (
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Data da Transação
                          </Label>
                          <div className="mt-1 text-sm">
                            {format(
                              new Date(alertDetails.transacao.data),
                              "dd/MM/yyyy HH:mm",
                              {
                                locale: ptBR,
                              }
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(alertDetails.responsavel ||
                  alertDetails.data_resolucao ||
                  alertDetails.acao_tomada) && (
                  <div className="border-t pt-4">
                    <h4 className="font-medium mb-3">Dados Adicionais</h4>
                    <div className="grid gap-3 md:grid-cols-1">
                      {alertDetails.responsavel && (
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Nome Responsável:
                          </Label>
                          <div className="mt-1 text-sm font-medium">
                            {alertDetails.responsavel}
                          </div>
                        </div>
                      )}
                      {alertDetails.data_resolucao && (
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Data Resolução:
                          </Label>
                          <div className="mt-1 text-sm font-medium">
                            {format(
                              new Date(alertDetails.data_resolucao),
                              "dd/MM/yyyy HH:mm",
                              {
                                locale: ptBR,
                              }
                            )}
                          </div>
                        </div>
                      )}
                      {alertDetails.acao_tomada && (
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Ação tomada:
                          </Label>
                          <div className="mt-1 text-sm">
                            {alertDetails.acao_tomada}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">
                  Nenhum detalhe disponível
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setDetailsDialogOpen(false);
                  setSelectedAlert(null);
                  setAlertDetails(null);
                }}
              >
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageLayout>
    </Layout>
  );
}
