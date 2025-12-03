import { Layout } from "@/components/Layout";
import { MetricCard } from "@/components/MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  DollarSign,
  CreditCard,
  TrendingUp,
  Calendar,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Tooltip as UITooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useEffect } from "react";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function Dashboard() {
  // Carregar período do localStorage na inicialização
  const loadRangeFromStorage = (): { from: Date; to?: Date } | undefined => {
    try {
      const stored = localStorage.getItem("dashboardPeriod");
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          from: new Date(parsed.from),
          to: parsed.to ? new Date(parsed.to) : undefined,
        };
      }
    } catch (e) {
      console.error("Error loading period from storage:", e);
    }
    return undefined;
  };

  const [range, setRangeState] = useState<
    { from: Date; to?: Date } | undefined
  >(loadRangeFromStorage());

  // Novo estado para filtros de ano e mês
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>("all");

  // Carregar filtros salvos (ano, mês, órgãos) ao iniciar
  // Se não houver filtros salvos, buscar o último ano/mês do banco de dados
  useEffect(() => {
    const loadFilters = async () => {
      try {
        const storedFilters = localStorage.getItem("dashboardFilters");
        if (storedFilters) {
          const parsed = JSON.parse(storedFilters);
          if (parsed.year) setSelectedYear(parsed.year);
          if (parsed.month) setSelectedMonth(parsed.month);
          if (parsed.codigo_orgao_superior) {
            setSelectedOrgaoSuperior(parsed.codigo_orgao_superior);
          }
          if (parsed.codigo_orgao) {
            setSelectedOrgao(parsed.codigo_orgao);
          }
        } else {
          // Se não há filtros salvos, buscar o último ano/mês do banco
          try {
            const apiBase =
              (import.meta as unknown as ImportMeta & {
                env: { VITE_API_BASE?: string };
              }).env.VITE_API_BASE || "http://localhost:4000";
            
            const response = await fetch(`${apiBase}/api/metrics/latest`);
            if (response.ok) {
              const data = await response.json();
              if (data.year && data.month) {
                setSelectedYear(data.year);
                setSelectedMonth(data.month);
                // Salvar no localStorage para próximas vezes
                localStorage.setItem(
                  "dashboardFilters",
                  JSON.stringify({
                    year: data.year,
                    month: data.month,
                  })
                );
              }
            }
          } catch (error) {
            console.error("Error fetching latest year/month:", error);
          }
        }
      } catch (e) {
        console.error("Error loading dashboard filters:", e);
      }
    };

    loadFilters();
  }, []);

  // Sempre que ano/mês mudarem, atualizar o range (para Analysis e outros lugares)
  useEffect(() => {
    if (selectedYear !== "all" && selectedMonth !== "all") {
      const y = parseInt(selectedYear);
      const m = parseInt(selectedMonth) - 1; // Date usa 0-11
      const from = startOfMonth(new Date(y, m, 1));
      const to = endOfMonth(from);
      setRangeState({ from, to });
      localStorage.setItem(
        "dashboardPeriod",
        JSON.stringify({
          from: from.toISOString(),
          to: to.toISOString(),
        })
      );
    } else if (selectedYear === "all" && selectedMonth === "all") {
      setRangeState(undefined);
      localStorage.removeItem("dashboardPeriod");
    }
  }, [selectedYear, selectedMonth]);

  // Função para exibir o texto do filtro de período (ano/mês)
  const formatPeriodDisplay = (): string => {
    if (selectedYear === "all" && selectedMonth === "all")
      return "Todos os períodos";
    if (selectedYear !== "all" && selectedMonth === "all")
      return `Ano ${selectedYear}`;
    if (selectedYear === "all" && selectedMonth !== "all")
      return format(new Date(2000, parseInt(selectedMonth) - 1, 1), "MMMM", {
        locale: ptBR,
      });
    return format(
      new Date(parseInt(selectedYear), parseInt(selectedMonth) - 1, 1),
      "MMMM yyyy",
      { locale: ptBR }
    );
  };

  type Alert = {
    id: string;
    id_teste?: string;
    title: string;
    portador: string;
    valor: string;
    data: string; // YYYY-MM-DD
    severity: string;
  };

  type Metrics = {
    totalTransactions: number;
    totalValue: number;
    ticketAverage: number;
    portadores: number;
  };

  type DailyData = {
    date: string;
    count: number;
    totalValue: number;
  };

  type AlertDistribution = {
    id_teste: string;
    tipo?: string;
    regra?: string;
    count: number;
    severity: string;
  };

  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [dailyData, setDailyData] = useState<DailyData[]>([]);
  const [alertDistribution, setAlertDistribution] = useState<
    AlertDistribution[]
  >([]);
  const [alertsPage, setAlertsPage] = useState(1);
  const [alertsTotalPages, setAlertsTotalPages] = useState(1);
  const [selectedAlertType, setSelectedAlertType] = useState<string>("all");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("all");
  const [selectedOrgaoSuperior, setSelectedOrgaoSuperior] =
    useState<string>("all");
  const [selectedOrgao, setSelectedOrgao] = useState<string>("all");
  const [orgaosSuperiores, setOrgaosSuperiores] = useState<
    Array<{ codigo: number; nome: string }>
  >([]);
  const [orgaos, setOrgaos] = useState<
    Array<{ codigo: number; nome: string; codigo_orgao_superior: number }>
  >([]);
  const [loadingOrgaos, setLoadingOrgaos] = useState(false);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [loadingDailyData, setLoadingDailyData] = useState(false);
  const [loadingDistribution, setLoadingDistribution] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const API_BASE =
    (import.meta as unknown as ImportMeta & { env: { VITE_API_BASE?: string } })
      .env.VITE_API_BASE || "http://localhost:4000";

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

  const getSeverityLabel = (severity: string) => {
    switch (severity) {
      case "critical":
        return "Crítico";
      case "high":
        return "Alto";
      case "medium":
        return "Médio";
      case "low":
        return "Baixo";
      default:
        return severity;
    }
  };

  const getAlertRuleName = (id_teste: string): string => {
    const rules: Record<string, string> = {
      A1: "A1 - Limite diário excedido",
      A2: "A2 - Limite mensal excedido",
      A3: "A3 - Transação em fim de semana",
      A4: "A4 - Saque em dinheiro",
    };
    return rules[id_teste] || `${id_teste} - Alerta não categorizado`;
  };

  const getAlertRule = (id_teste: string): string => {
    const rules: Record<string, string> = {
      A1: "Transações que ultrapassam R$ 5.000 em 24h",
      A2: "Soma mensal que excede R$ 20.000",
      A3: "Compras realizadas em sábados e domingos",
      A4: "Operações de saque não permitidas pela política",
      A5: "CNPJ/CPF não consta na lista branca",
      A6: "Mais de 3 transações em 1 hora (mesmo favorecido)",
    };
    return rules[id_teste] || "Regra não definida";
  };

  // Persistir filtros completos do Dashboard (ano, mês, órgãos) para outras páginas
  useEffect(() => {
    const filtersToStore = {
      year: selectedYear !== "all" ? selectedYear : null,
      month: selectedMonth !== "all" ? selectedMonth : null,
      codigo_orgao_superior:
        selectedOrgaoSuperior !== "all" ? selectedOrgaoSuperior : null,
      codigo_orgao: selectedOrgao !== "all" ? selectedOrgao : null,
    };
    try {
      localStorage.setItem("dashboardFilters", JSON.stringify(filtersToStore));
    } catch (e) {
      console.error("Error saving dashboard filters:", e);
    }
  }, [selectedYear, selectedMonth, selectedOrgaoSuperior, selectedOrgao]);

  const formatCPF = (cpfHash: string): string => {
    if (!cpfHash) return "CPF ***.***.***-**";

    // Remover todos os não-dígitos para pegar apenas números/hex
    const digits = cpfHash.replace(/\D/g, "");

    if (digits.length < 6) {
      return "CPF ***.***.***-**";
    }

    // Pegar os últimos 6 dígitos para formar os dígitos visíveis
    const lastDigits = digits.slice(-6);

    // Formatar como ***.XXX.XXX-**
    const part1 = lastDigits.slice(0, 3);
    const part2 = lastDigits.slice(3, 6);

    return `CPF ***.${part1}.${part2}-**`;
  };

  const getAlertRuleColor = (id_teste: string, severity: string): string => {
    // Cores específicas por tipo de alerta conforme layout
    const colorMap: Record<string, string> = {
      A1: "bg-destructive", // Vermelho
      A2: "bg-warning", // Laranja/Amarelo
      A3: "bg-accent", // Azul
      A4: "bg-destructive", // Vermelho
      A5: "bg-warning", // Laranja/Amarelo
      A6: "bg-accent", // Azul
    };

    return (
      colorMap[id_teste] ||
      (severity === "high"
        ? "bg-destructive"
        : severity === "medium"
        ? "bg-warning"
        : "bg-accent")
    );
  };

  // Persistir filtros completos do Dashboard (ano, mês, órgãos) para outras páginas
  useEffect(() => {
    const filtersToStore = {
      year: selectedYear !== "all" ? selectedYear : null,
      month: selectedMonth !== "all" ? selectedMonth : null,
      codigo_orgao_superior:
        selectedOrgaoSuperior !== "all" ? selectedOrgaoSuperior : null,
      codigo_orgao: selectedOrgao !== "all" ? selectedOrgao : null,
    };
    try {
      localStorage.setItem("dashboardFilters", JSON.stringify(filtersToStore));
    } catch (e) {
      console.error("Error saving dashboard filters:", e);
    }
  }, [selectedYear, selectedMonth, selectedOrgaoSuperior, selectedOrgao]);

  // Buscar lista de órgãos superiores e órgãos
  useEffect(() => {
    const fetchOrgaos = async () => {
      setLoadingOrgaos(true);
      try {
        const [superioresRes, orgaosRes] = await Promise.all([
          fetch(`${API_BASE}/api/orgaos-superiores`),
          fetch(`${API_BASE}/api/orgaos`),
        ]);

        if (superioresRes.ok) {
          const superiores = await superioresRes.json();
          setOrgaosSuperiores(superiores);
        }

        if (orgaosRes.ok) {
          const orgaosData = await orgaosRes.json();
          setOrgaos(orgaosData);
        }
      } catch (err) {
        console.error("Error fetching orgaos:", err);
      } finally {
        setLoadingOrgaos(false);
      }
    };

    fetchOrgaos();
  }, [API_BASE]);

  // Buscar órgãos quando o órgão superior mudar
  useEffect(() => {
    const fetchOrgaos = async () => {
      if (selectedOrgaoSuperior === "all") {
        try {
          const res = await fetch(`${API_BASE}/api/orgaos`);
          if (res.ok) {
            const data = await res.json();
            setOrgaos(data);
          }
        } catch (err) {
          console.error("Error fetching orgaos:", err);
        }
      } else {
        try {
          const res = await fetch(
            `${API_BASE}/api/orgaos?codigo_orgao_superior=${selectedOrgaoSuperior}`
          );
          if (res.ok) {
            const data = (await res.json()) as Array<{
              codigo: number;
              nome: string;
              codigo_orgao_superior: number;
            }>;
            setOrgaos(data);
            // Resetar seleção de órgão se não estiver mais disponível
            if (
              selectedOrgao !== "all" &&
              !data.find((o) => o.codigo.toString() === selectedOrgao)
            ) {
              setSelectedOrgao("all");
            }
          }
        } catch (err) {
          console.error("Error fetching orgaos:", err);
        }
      }
    };

    fetchOrgaos();
  }, [API_BASE, selectedOrgaoSuperior, selectedOrgao]);

  // Resetar página quando período ou filtros mudarem
  useEffect(() => {
    setAlertsPage(1);
  }, [range, selectedOrgaoSuperior, selectedOrgao]);

  useEffect(() => {
    const fetchData = async () => {
      setError(null);
      setLoadingMetrics(true);
      setLoadingAlerts(true);
      setLoadingDailyData(true);
      setLoadingDistribution(true);

      try {
        const params: string[] = [];
        if (selectedYear !== "all") params.push(`year=${selectedYear}`);
        if (selectedMonth !== "all") params.push(`month=${selectedMonth}`);
        if (selectedOrgaoSuperior !== "all")
          params.push(`codigo_orgao_superior=${selectedOrgaoSuperior}`);
        if (selectedOrgao !== "all")
          params.push(`codigo_orgao=${selectedOrgao}`);
        const q = params.length ? `?${params.join("&")}` : "";

        // Usar endpoint monthly quando não houver ano/mês selecionados, daily quando houver
        const chartEndpoint =
          selectedYear !== "all" && selectedMonth !== "all"
            ? `${API_BASE}/api/metrics/daily${q}`
            : `${API_BASE}/api/metrics/monthly`;

        // Adicionar filtro de tipo de alerta se selecionado
        const alertTypeParam =
          selectedAlertType !== "all" ? `&id_teste=${selectedAlertType}` : "";
        // Adicionar filtro de severidade se selecionado
        const severityParam =
          selectedSeverity !== "all" ? `&severity=${selectedSeverity}` : "";
        const alertsQuery = params.length
          ? `${q}&page=${alertsPage}&limit=50${alertTypeParam}${severityParam}`
          : `?page=${alertsPage}&limit=50${alertTypeParam}${severityParam}`;

        const [mRes, aRes, dRes, distRes] = await Promise.all([
          fetch(`${API_BASE}/api/metrics${q}`),
          fetch(`${API_BASE}/api/alerts${alertsQuery}`),
          fetch(chartEndpoint),
          fetch(`${API_BASE}/api/alerts/distribution${q}`),
        ]);

        if (!mRes.ok) throw new Error(`metrics HTTP ${mRes.status}`);
        if (!aRes.ok) throw new Error(`alerts HTTP ${aRes.status}`);
        if (!dRes.ok) throw new Error(`chart metrics HTTP ${dRes.status}`);
        if (!distRes.ok)
          throw new Error(`alert distribution HTTP ${distRes.status}`);

        const mJson = await mRes.json();
        const aJson = await aRes.json();
        const dJson = await dRes.json();
        const distJson = await distRes.json();

        setMetrics(mJson);
        setAlerts(aJson.data || aJson);
        setAlertsTotalPages(aJson.pagination?.totalPages || 1);
        setDailyData(dJson);
        setAlertDistribution(distJson);
      } catch (err) {
        setError(String(err));
      } finally {
        setLoadingMetrics(false);
        setLoadingAlerts(false);
        setLoadingDailyData(false);
        setLoadingDistribution(false);
      }
    };

    fetchData();
  }, [
    range,
    API_BASE,
    alertsPage,
    selectedAlertType,
    selectedSeverity,
    selectedOrgaoSuperior,
    selectedOrgao,
    selectedYear,
    selectedMonth,
  ]);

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

        {/* Filters */}
        <Card>
          <CardContent className="flex flex-wrap items-center gap-4 py-4">
            {/* Filtro Ano */}
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">
                Ano Extrato:
              </span>
              <Select
                value={selectedYear}
                onValueChange={(v) => setSelectedYear(v)}
              >
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {Array.from({ length: 6 }).map((_, i) => {
                    const y = currentYear - i;
                    return (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* Filtro Mês */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">
                Mês Extrato:
              </span>
              <Select
                value={selectedMonth}
                onValueChange={(v) => setSelectedMonth(v)}
              >
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {Array.from({ length: 12 }).map((_, i) => {
                    const monthIndex = i; // 0-11
                    const label = format(
                      new Date(2000, monthIndex, 1),
                      "MMMM",
                      { locale: ptBR }
                    );
                    const value = String(monthIndex + 1); // 1-12
                    return (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* Filtro Órgão Superior */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">
                Órgão Superior:
              </span>
              <Select
                value={selectedOrgaoSuperior}
                onValueChange={setSelectedOrgaoSuperior}
                disabled={loadingOrgaos}
              >
                <SelectTrigger className="w-[250px]">
                  <SelectValue placeholder="Todos os órgãos superiores" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    Todos os órgãos superiores
                  </SelectItem>
                  {orgaosSuperiores.map((orgao) => (
                    <SelectItem
                      key={orgao.codigo}
                      value={orgao.codigo.toString()}
                    >
                      {orgao.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Filtro Órgão */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">
                Órgão:
              </span>
              <Select
                value={selectedOrgao}
                onValueChange={setSelectedOrgao}
                disabled={loadingOrgaos || selectedOrgaoSuperior === "all"}
              >
                <SelectTrigger className="w-[250px]">
                  <SelectValue placeholder="Todos os órgãos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os órgãos</SelectItem>
                  {orgaos.map((orgao) => (
                    <SelectItem
                      key={orgao.codigo}
                      value={orgao.codigo.toString()}
                    >
                      {orgao.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Metrics Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total de Transações"
            value={
              loadingMetrics
                ? "..."
                : metrics
                ? String(metrics.totalTransactions)
                : "-"
            }
            change={{ value: 0, trend: "up" }}
            icon={<CreditCard className="h-5 w-5" />}
          />
          <MetricCard
            title="Valor Total"
            value={
              loadingMetrics
                ? "..."
                : metrics
                ? new Intl.NumberFormat("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  }).format(metrics.totalValue)
                : "-"
            }
            change={{ value: 0, trend: "up" }}
            icon={<DollarSign className="h-5 w-5" />}
          />
          <MetricCard
            title="Alertas Ativos"
            value={
              loadingDistribution
                ? "..."
                : String(
                    alertDistribution.reduce(
                      (total, item) => total + item.count,
                      0
                    )
                  )
            }
            variant="alert"
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <MetricCard
            title="Portadores Ativos"
            value={
              loadingMetrics
                ? "..."
                : metrics
                ? String(metrics.portadores)
                : "-"
            }
            change={{ value: 0, trend: "down" }}
            icon={<Users className="h-5 w-5" />}
          />
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-accent" />
                {range?.from
                  ? "Volume de Transações por Dia"
                  : "Volume de Transações por Mês"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingDailyData ? (
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  Carregando...
                </div>
              ) : dailyData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  Nenhum dado disponível para o período selecionado
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={256}>
                  <LineChart
                    data={dailyData
                      // Filtrar itens sem data para evitar erros
                      .filter((item) => item && item.date)
                      .sort((a, b) => {
                        // Ordenar por data para garantir ordem correta
                        const dateA = new Date(a.date + "T00:00:00").getTime();
                        const dateB = new Date(b.date + "T00:00:00").getTime();
                        return dateA - dateB;
                      })
                      .map((item) => {
                        if (!item.date) {
                          return {
                            date: "",
                            count: item.count,
                          };
                        }

                        // Garantir que a data seja parseada corretamente
                        const dateStr = item.date.includes("T")
                          ? item.date.split("T")[0]
                          : item.date;
                        const dateObj = new Date(dateStr + "T00:00:00");

                        return {
                          date: range?.from
                            ? format(dateObj, "dd/MM", {
                                locale: ptBR,
                              })
                            : format(dateObj, "MMM yyyy", {
                                locale: ptBR,
                              }),
                          count: item.count,
                        };
                      })}
                    margin={{
                      top: 5,
                      right: 10,
                      left: 10,
                      bottom: range?.from ? 5 : 60,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      className="stroke-muted"
                    />
                    <XAxis
                      dataKey="date"
                      className="text-xs"
                      tick={{
                        fill: "hsl(var(--muted-foreground))",
                        fontSize: 11,
                      }}
                      angle={range?.from ? 0 : -45}
                      textAnchor={range?.from ? "middle" : "end"}
                      height={range?.from ? 40 : 70}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      className="text-xs"
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--popover))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px",
                      }}
                      labelStyle={{ color: "hsl(var(--foreground))" }}
                      formatter={(value: number) => [value, "Total"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={{ fill: "hsl(var(--primary))", r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Distribuição de Alertas por Tipo</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingDistribution ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-sm text-muted-foreground">
                    Carregando...
                  </div>
                </div>
              ) : alertDistribution.length === 0 ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-sm text-muted-foreground">
                    Nenhum alerta encontrado
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {alertDistribution.map((item) => (
                    <div
                      key={item.id_teste}
                      className="flex items-center gap-3"
                    >
                      <UITooltip>
                        <TooltipTrigger asChild>
                          <div
                            className={`h-3 w-3 rounded-full cursor-help ${getAlertRuleColor(
                              item.id_teste,
                              item.severity
                            )}`}
                          />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="font-medium">
                            {item.tipo || getAlertRuleName(item.id_teste)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {item.regra || getAlertRule(item.id_teste)}
                          </p>
                        </TooltipContent>
                      </UITooltip>
                      <span className="flex-1 text-sm text-foreground">
                        {item.tipo || getAlertRuleName(item.id_teste)}
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Alerts Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Alertas Recentes</CardTitle>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="alert-type-filter"
                    className="text-sm text-muted-foreground"
                  >
                    Tipo de Alerta:
                  </label>
                  <Select
                    value={selectedAlertType}
                    onValueChange={(value) => {
                      setSelectedAlertType(value);
                      setAlertsPage(1); // Resetar para página 1 ao mudar o filtro
                    }}
                  >
                    <SelectTrigger id="alert-type-filter" className="w-[180px]">
                      <SelectValue placeholder="Todos os tipos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os tipos</SelectItem>
                      <SelectItem value="A1">A1 - Limite diário</SelectItem>
                      <SelectItem value="A2">A2 - Limite mensal</SelectItem>
                      <SelectItem value="A3">A3 - Fim de semana</SelectItem>
                      <SelectItem value="A4">A4 - Saque em dinheiro</SelectItem>
                      <SelectItem value="A5">
                        A5 - Favorecido não cadastrado
                      </SelectItem>
                      <SelectItem value="A6">
                        A6 - Múltiplas transações
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="severity-filter"
                    className="text-sm text-muted-foreground"
                  >
                    Severidade:
                  </label>
                  <Select
                    value={selectedSeverity}
                    onValueChange={(value) => {
                      setSelectedSeverity(value);
                      setAlertsPage(1); // Resetar para página 1 ao mudar o filtro
                    }}
                  >
                    <SelectTrigger id="severity-filter" className="w-[140px]">
                      <SelectValue placeholder="Todas as severidades" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas as severidades</SelectItem>
                      <SelectItem value="critical">Crítico</SelectItem>
                      <SelectItem value="high">Alto</SelectItem>
                      <SelectItem value="medium">Médio</SelectItem>
                      <SelectItem value="low">Baixo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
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
                    <th className="pb-3 text-right text-sm font-medium text-muted-foreground pr-12">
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
                  {alerts.map((alert) => (
                    <tr
                      key={alert.id}
                      className="border-b border-border last:border-0"
                    >
                      <td className="py-4 text-sm font-medium text-foreground">
                        {alert.id_teste || alert.id}
                      </td>
                      <td className="py-4 text-sm text-foreground">
                        {alert.title}
                      </td>
                      <td className="py-4 text-sm text-muted-foreground">
                        {formatCPF(alert.portador)}
                      </td>
                      <td className="py-4 text-right text-sm font-medium text-foreground pr-12">
                        {alert.valor}
                      </td>
                      <td className="py-4 text-sm text-muted-foreground">
                        {alert.data
                          ? format(new Date(alert.data), "dd/MM/yyyy", {
                              locale: ptBR,
                            })
                          : "-"}
                      </td>
                      <td className="py-4">
                        <Badge className={getSeverityColor(alert.severity)}>
                          {getSeverityLabel(alert.severity)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Paginação */}
            {alertsTotalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                <div className="text-sm text-muted-foreground">
                  Página {alertsPage} de {alertsTotalPages}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAlertsPage((p) => Math.max(1, p - 1))}
                    disabled={alertsPage === 1 || loadingAlerts}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setAlertsPage((p) => Math.min(alertsTotalPages, p + 1))
                    }
                    disabled={alertsPage === alertsTotalPages || loadingAlerts}
                  >
                    Próxima
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
