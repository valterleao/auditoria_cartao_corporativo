import { Layout } from "@/components/Layout";
import { PageLayout } from "@/components/PageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/components/ui/pagination";
import {
  Search,
  Download,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function Transactions() {
  type Transaction = {
    id: number;
    cpfPortador: string;
    dataTransacao: string;
    favorecido: string;
    cnpjFavorecido: string;
    valor: number;
    tipo: string;
    status: string;
  };

  type Metrics = {
    totalTransactions: number;
    totalValue: number;
    ticketAverage: number;
    portadores: number;
  };

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<{
    from: Date;
    to?: Date;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<{
    status?: string;
    tipo?: string;
    valorMin?: string;
    valorMax?: string;
  }>({});
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [exporting, setExporting] = useState(false);

  const API_BASE =
    (import.meta as unknown as ImportMeta & { env: { VITE_API_BASE?: string } })
      .env.VITE_API_BASE || "http://localhost:4000";

  // Carregar período do localStorage (para compatibilidade)
  useEffect(() => {
    try {
      const stored = localStorage.getItem("dashboardPeriod");
      if (stored) {
        const parsed = JSON.parse(stored);
        setSelectedPeriod({
          from: new Date(parsed.from),
          to: parsed.to ? new Date(parsed.to) : undefined,
        });
      }
    } catch (e) {
      console.error("Error loading period from storage:", e);
    }
  }, []);

  // Ler filtros atuais do Dashboard direto do localStorage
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

  // Debounce para busca
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Buscar transações e métricas (usando sempre os filtros mais recentes do Dashboard)
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadingMetrics(true);
    setError(null);

    const filters = getDashboardFilters();

    const params: string[] = [];
    // Usar apenas os filtros do Dashboard (year, month, orgao_superior, orgao)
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
    // Filtros locais da página de Transações
    if (debouncedSearch.trim()) {
      params.push(`q=${encodeURIComponent(debouncedSearch.trim())}`);
    }
    if (advancedFilters.status) {
      params.push(`status=${encodeURIComponent(advancedFilters.status)}`);
    }
    const q = params.length ? `?${params.join("&")}` : "";

    console.log("Fetching transactions with filters:", {
      dashboardFilters: filters,
      search: debouncedSearch,
      status: advancedFilters.status,
      tipo: advancedFilters.tipo,
      valorMin: advancedFilters.valorMin,
      valorMax: advancedFilters.valorMax,
      url: `${API_BASE}/api/transactions${q}`,
    });

    Promise.all([
      fetch(`${API_BASE}/api/transactions${q}`),
      fetch(`${API_BASE}/api/metrics${q}`),
    ])
      .then(([transRes, metricsRes]) => {
        if (!transRes.ok)
          throw new Error(`transactions HTTP ${transRes.status}`);
        if (!metricsRes.ok)
          throw new Error(`metrics HTTP ${metricsRes.status}`);
        return Promise.all([transRes.json(), metricsRes.json()]);
      })
      .then(([transData, metricsData]) => {
        if (mounted) {
          console.log(`Received ${transData.length} transactions from API`);
          // Aplicar filtros adicionais no cliente (tipo, valor min/max)
          let filtered = transData;

          if (advancedFilters.tipo) {
            const beforeCount = filtered.length;
            const tipoFilter = advancedFilters.tipo.toLowerCase();

            if (tipoFilter === "sigilo") {
              // Filtrar transações com dados sigilosos (cpfPortador = "Dados Sigilosos")
              filtered = filtered.filter(
                (t: Transaction) => t.cpfPortador === "Dados Sigilosos"
              );
            } else {
              // Filtrar por tipo de transação (busca parcial)
              filtered = filtered.filter((t: Transaction) =>
                t.tipo.toLowerCase().includes(tipoFilter)
              );
            }

            console.log(
              `After tipo filter (${
                advancedFilters.tipo === "Sigilo"
                  ? "sigilosos"
                  : `contains "${advancedFilters.tipo}"`
              }): ${beforeCount} -> ${filtered.length}`
            );
          }

          if (advancedFilters.valorMin) {
            const min = parseFloat(advancedFilters.valorMin);
            if (!isNaN(min)) {
              const beforeCount = filtered.length;
              filtered = filtered.filter((t: Transaction) => t.valor >= min);
              console.log(
                `After valorMin filter: ${beforeCount} -> ${filtered.length}`
              );
            }
          }

          if (advancedFilters.valorMax) {
            const max = parseFloat(advancedFilters.valorMax);
            if (!isNaN(max)) {
              const beforeCount = filtered.length;
              filtered = filtered.filter((t: Transaction) => t.valor <= max);
              console.log(
                `After valorMax filter: ${beforeCount} -> ${filtered.length}`
              );
            }
          }

          console.log(`Final filtered transactions: ${filtered.length}`);
          setTransactions(filtered);
          setMetrics(metricsData);
        }
      })
      .catch((err) => {
        if (mounted) setError(String(err));
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
          setLoadingMetrics(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [API_BASE, debouncedSearch, advancedFilters]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "aprovado":
        return (
          <Badge className="bg-success text-success-foreground">Aprovado</Badge>
        );
      case "alerta":
        return (
          <Badge className="bg-warning text-warning-foreground">Alerta</Badge>
        );
      case "rejeitado":
        return (
          <Badge className="bg-destructive text-destructive-foreground">
            Rejeitado
          </Badge>
        );
      default:
        return <Badge variant="outline">Pendente</Badge>;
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
      advancedFilters.tipo ||
      advancedFilters.valorMin ||
      advancedFilters.valorMax
    );
  };

  // Formatar exibição dos filtros do Dashboard
  const formatDashboardFiltersDisplay = (): string => {
    const filters = getDashboardFilters();
    const parts: string[] = [];

    if (filters.year && filters.year !== "all") {
      if (filters.month && filters.month !== "all") {
        parts.push(
          format(
            new Date(parseInt(filters.year), parseInt(filters.month) - 1, 1),
            "MMMM yyyy",
            { locale: ptBR }
          )
        );
      } else {
        parts.push(`Ano ${filters.year}`);
      }
    } else if (filters.month && filters.month !== "all") {
      parts.push(
        format(new Date(2000, parseInt(filters.month) - 1, 1), "MMMM", {
          locale: ptBR,
        })
      );
    }

    // Nota: informações de órgão podem ser adicionadas aqui se necessário

    return parts.length > 0 ? parts.join(" • ") : "";
  };

  // Calcular transações paginadas
  const paginatedTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return transactions.slice(startIndex, endIndex);
  }, [transactions, currentPage]);

  const totalPages = Math.ceil(transactions.length / itemsPerPage);

  // Resetar para página 1 quando os filtros mudarem
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, advancedFilters]);

  // Função auxiliar para escapar valores CSV
  const escapeCsvValue = (value: string): string => {
    if (value.includes(",") || value.includes('"') || value.includes("\n")) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  // Função para exportar transações
  const handleExport = async () => {
    setExporting(true);
    try {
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
      const q = params.length ? `?${params.join("&")}` : "";

      // Buscar todas as transações (sem limite de paginação)
      const url = q
        ? `${API_BASE}/api/transactions${q}&limit=100000`
        : `${API_BASE}/api/transactions?limit=100000`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Erro ao buscar transações: HTTP ${response.status}`);
      }

      let allTransactions = await response.json();

      // Aplicar filtros adicionais no cliente (tipo, valor min/max)
      if (advancedFilters.tipo) {
        const tipoFilter = advancedFilters.tipo.toLowerCase();
        if (tipoFilter === "sigilo") {
          allTransactions = allTransactions.filter(
            (t: Transaction) => t.cpfPortador === "Dados Sigilosos"
          );
        } else {
          allTransactions = allTransactions.filter((t: Transaction) =>
            t.tipo.toLowerCase().includes(tipoFilter)
          );
        }
      }

      if (advancedFilters.valorMin) {
        const min = parseFloat(advancedFilters.valorMin);
        if (!isNaN(min)) {
          allTransactions = allTransactions.filter(
            (t: Transaction) => t.valor >= min
          );
        }
      }

      if (advancedFilters.valorMax) {
        const max = parseFloat(advancedFilters.valorMax);
        if (!isNaN(max)) {
          allTransactions = allTransactions.filter(
            (t: Transaction) => t.valor <= max
          );
        }
      }

      // Preparar dados do relatório
      const periodText = formatDashboardFiltersDisplay() || "Todos os períodos";

      // Criar conteúdo CSV
      const csvLines: string[] = [];

      // Cabeçalho do relatório
      csvLines.push("RELATÓRIO DE TRANSAÇÕES - CORPORATE CARD GUARDIAN");
      csvLines.push(`Período: ${periodText}`);
      csvLines.push(`Data de Geração: ${format(new Date(), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}`);
      csvLines.push(`Total de Transações: ${allTransactions.length}`);
      csvLines.push("");

      // Resumo Executivo
      csvLines.push("=== RESUMO EXECUTIVO ===");
      csvLines.push(`Total de Transações,${allTransactions.length}`);
      const totalValue = allTransactions.reduce(
        (sum: number, t: Transaction) => sum + t.valor,
        0
      );
      csvLines.push(
        `Valor Total,R$ ${totalValue.toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      );
      const ticketAverage =
        allTransactions.length > 0 ? totalValue / allTransactions.length : 0;
      csvLines.push(
        `Ticket Médio,R$ ${ticketAverage.toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      );
      const uniquePortadores = new Set(
        allTransactions.map((t: Transaction) => t.cpfPortador)
      ).size;
      csvLines.push(`Portadores Únicos,${uniquePortadores}`);
      csvLines.push("");

      // Filtros Aplicados
      if (hasActiveFilters()) {
        csvLines.push("=== FILTROS APLICADOS ===");
        if (debouncedSearch) {
          csvLines.push(`Busca,"${escapeCsvValue(debouncedSearch)}"`);
        }
        if (advancedFilters.status) {
          csvLines.push(`Status,${escapeCsvValue(advancedFilters.status)}`);
        }
        if (advancedFilters.tipo) {
          csvLines.push(`Tipo,${escapeCsvValue(advancedFilters.tipo)}`);
        }
        if (advancedFilters.valorMin) {
          csvLines.push(
            `Valor Mínimo,R$ ${parseFloat(advancedFilters.valorMin).toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`
          );
        }
        if (advancedFilters.valorMax) {
          csvLines.push(
            `Valor Máximo,R$ ${parseFloat(advancedFilters.valorMax).toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`
          );
        }
        csvLines.push("");
      }

      // Detalhamento de Transações
      csvLines.push("=== DETALHAMENTO DE TRANSAÇÕES ===");
      csvLines.push(
        "ID,Data/Hora,Portador,Favorecido,CNPJ/CPF,Tipo,Valor,Status"
      );
      allTransactions.forEach((transaction: Transaction) => {
        const dataHora =
          transaction.cpfPortador === "Dados Sigilosos"
            ? "Dados Sigilosos"
            : new Date(transaction.dataTransacao).toLocaleString("pt-BR");
        const valor = transaction.valor.toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });

        csvLines.push(
          `${transaction.id},${escapeCsvValue(dataHora)},${escapeCsvValue(transaction.cpfPortador)},${escapeCsvValue(transaction.favorecido)},${escapeCsvValue(transaction.cnpjFavorecido)},${escapeCsvValue(transaction.tipo)},R$ ${valor},${escapeCsvValue(transaction.status)}`
        );
      });

      // Converter para CSV e fazer download
      const csvContent = csvLines.join("\n");
      const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      const fileName = `transacoes_${periodText.replace(/\s+/g, "_").replace(/\//g, "-")}_${format(new Date(), "yyyyMMdd_HHmmss", { locale: ptBR })}.csv`;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Erro ao exportar transações:", err);
      setError(`Erro ao exportar transações: ${String(err)}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Layout>
      <PageLayout
        title="Monitoramento de Transações"
        description={
          <>
            Visualização completa de todas as operações do cartão corporativo
            {formatDashboardFiltersDisplay() && (
              <span className="ml-2 text-xs">
                • {formatDashboardFiltersDisplay()}
              </span>
            )}
          </>
        }
        headerAction={
          <Button
            className="gap-2"
            onClick={handleExport}
            disabled={exporting || loading}
          >
            <Download className="h-4 w-4" />
            {exporting ? "Exportando..." : "Exportar"}
          </Button>
        }
      >
        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loadingMetrics
                  ? "..."
                  : metrics?.totalTransactions.toLocaleString("pt-BR") || "0"}
              </div>
              <div className="text-sm text-muted-foreground">
                Total de Transações
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loadingMetrics
                  ? "..."
                  : metrics?.totalValue
                  ? metrics.totalValue >= 1000000
                    ? `R$ ${(metrics.totalValue / 1000000).toFixed(1)}M`
                    : metrics.totalValue >= 1000
                    ? `R$ ${(metrics.totalValue / 1000).toFixed(1)}K`
                    : `R$ ${metrics.totalValue.toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`
                  : "R$ 0"}
              </div>
              <div className="text-sm text-muted-foreground">Volume Total</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loadingMetrics ? "..." : metrics?.portadores || "0"}
              </div>
              <div className="text-sm text-muted-foreground">
                Portadores Ativos
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loadingMetrics
                  ? "..."
                  : metrics?.ticketAverage
                  ? `R$ ${metrics.ticketAverage.toLocaleString("pt-BR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`
                  : "R$ 0,00"}
              </div>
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
                    Filtros Avançados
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
                      transações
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
                          <SelectItem value="aprovado">Aprovado</SelectItem>
                          <SelectItem value="alerta">Alerta</SelectItem>
                          <SelectItem value="rejeitado">Rejeitado</SelectItem>
                          <SelectItem value="pendente">Pendente</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="tipo">Tipo de Transação</Label>
                      <Select
                        value={advancedFilters.tipo || "all"}
                        onValueChange={(value) =>
                          setAdvancedFilters({
                            ...advancedFilters,
                            tipo: value === "all" ? undefined : value,
                          })
                        }
                      >
                        <SelectTrigger id="tipo">
                          <SelectValue placeholder="Todos os tipos" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos os tipos</SelectItem>
                          <SelectItem value="Compra">Compra</SelectItem>
                          <SelectItem value="Saque">Saque</SelectItem>
                          <SelectItem value="Pagamento">Pagamento</SelectItem>
                          <SelectItem value="Transferência">
                            Transferência
                          </SelectItem>
                          <SelectItem value="Sigilo">Sigilo</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="valorMin">Valor Mínimo (R$)</Label>
                        <Input
                          id="valorMin"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={advancedFilters.valorMin || ""}
                          onChange={(e) =>
                            setAdvancedFilters({
                              ...advancedFilters,
                              valorMin: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="valorMax">Valor Máximo (R$)</Label>
                        <Input
                          id="valorMax"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={advancedFilters.valorMax || ""}
                          onChange={(e) =>
                            setAdvancedFilters({
                              ...advancedFilters,
                              valorMax: e.target.value,
                            })
                          }
                        />
                      </div>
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
                    Status: {advancedFilters.status}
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
                {advancedFilters.tipo && (
                  <Badge variant="secondary" className="gap-1">
                    Tipo: {advancedFilters.tipo}
                    <button
                      onClick={() =>
                        setAdvancedFilters({
                          ...advancedFilters,
                          tipo: undefined,
                        })
                      }
                      className="ml-1 rounded-full hover:bg-muted"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                )}
                {advancedFilters.valorMin && (
                  <Badge variant="secondary" className="gap-1">
                    Min: R${" "}
                    {parseFloat(advancedFilters.valorMin).toLocaleString(
                      "pt-BR",
                      {
                        minimumFractionDigits: 2,
                      }
                    )}
                    <button
                      onClick={() =>
                        setAdvancedFilters({
                          ...advancedFilters,
                          valorMin: undefined,
                        })
                      }
                      className="ml-1 rounded-full hover:bg-muted"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                )}
                {advancedFilters.valorMax && (
                  <Badge variant="secondary" className="gap-1">
                    Max: R${" "}
                    {parseFloat(advancedFilters.valorMax).toLocaleString(
                      "pt-BR",
                      {
                        minimumFractionDigits: 2,
                      }
                    )}
                    <button
                      onClick={() =>
                        setAdvancedFilters({
                          ...advancedFilters,
                          valorMax: undefined,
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

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <CardTitle>
              Últimas Transações
              {transactions.length > 0 && (
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  ({transactions.length}{" "}
                  {transactions.length === 1 ? "transação" : "transações"})
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">
                  Carregando transações...
                </div>
              </div>
            ) : transactions.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">
                  {formatDashboardFiltersDisplay()
                    ? "Nenhuma transação encontrada para os filtros selecionados."
                    : "Nenhuma transação encontrada."}
                </div>
              </div>
            ) : (
              <>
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
                      {paginatedTransactions.map((transaction) => (
                        <tr
                          key={transaction.id}
                          className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                        >
                          <td className="py-4 text-sm text-foreground">
                            {transaction.cpfPortador === "Dados Sigilosos" ? (
                              <span className="text-muted-foreground italic">
                                Dados Sigilosos
                              </span>
                            ) : (
                              new Date(
                                transaction.dataTransacao
                              ).toLocaleString("pt-BR")
                            )}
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
                            R${" "}
                            {transaction.valor.toLocaleString("pt-BR", {
                              minimumFractionDigits: 2,
                            })}
                          </td>
                          <td className="py-4">
                            {getStatusBadge(transaction.status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    {totalPages > 1 && (
                      <tfoot>
                        <tr className="border-t border-border">
                          <td colSpan={5} className="py-4">
                            <div className="text-sm text-muted-foreground">
                              Página {currentPage} de {totalPages}
                            </div>
                          </td>
                          <td colSpan={2} className="py-4">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="default"
                                onClick={() =>
                                  setCurrentPage((prev) =>
                                    Math.max(1, prev - 1)
                                  )
                                }
                                disabled={currentPage === 1}
                                className="gap-1"
                              >
                                <ChevronLeft className="h-4 w-4" />
                                <span>Anterior</span>
                              </Button>
                              <Button
                                variant="outline"
                                size="default"
                                onClick={() =>
                                  setCurrentPage((prev) =>
                                    Math.min(totalPages, prev + 1)
                                  )
                                }
                                disabled={currentPage === totalPages}
                                className="gap-1"
                              >
                                <span>Próxima</span>
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </PageLayout>
    </Layout>
  );
}
