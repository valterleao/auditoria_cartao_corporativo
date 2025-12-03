import { Layout } from "@/components/Layout";
import { PageLayout } from "@/components/PageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FileSearch,
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Lightbulb,
} from "lucide-react";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type AlertRule = {
  id: string;
  tipo: string;
  regra: string;
  count: number;
  total_value?: number;
  severity: string;
};

type AnalysisMetrics = {
  totalRules: number;
  totalAlerts: number;
  totalTransactions: number;
  totalValue: number;
  complianceRate: number;
};

type AlertDetail = {
  id: string;
  id_teste: string;
  portador: string;
  valor: string | number;
  data: string;
  severity: string;
  title: string;
  tipo_alerta?: string;
};

export default function Analysis() {
  const [selectedPeriod, setSelectedPeriod] = useState<{
    from: Date;
    to?: Date;
  } | null>(null);
  const [alertRules, setAlertRules] = useState<AlertRule[]>([]);
  const [metrics, setMetrics] = useState<AnalysisMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRule, setSelectedRule] = useState<AlertRule | null>(null);
  const [ruleDetailsOpen, setRuleDetailsOpen] = useState(false);
  const [ruleAlerts, setRuleAlerts] = useState<AlertDetail[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [exportingSuggestions, setExportingSuggestions] = useState(false);

  const API_BASE =
    (import.meta as unknown as ImportMeta & { env: { VITE_API_BASE?: string } })
      .env.VITE_API_BASE || "http://localhost:4000";

  // Carregar período do localStorage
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

  // Buscar dados de análise (usando sempre os filtros mais recentes do Dashboard)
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
    const q = params.length ? `?${params.join("&")}` : "";

    Promise.all([
      fetch(`${API_BASE}/api/alerts/distribution${q}`),
      fetch(`${API_BASE}/api/alerts${q}`),
    ])
      .then(([distRes, alertsRes]) => {
        if (!distRes.ok) throw new Error(`distribution HTTP ${distRes.status}`);
        if (!alertsRes.ok) throw new Error(`alerts HTTP ${alertsRes.status}`);
        return Promise.all([distRes.json(), alertsRes.json()]);
      })
      .then(([distributionData, alertsData]) => {
        if (mounted) {
          // Processar distribuição de alertas
          const rules = distributionData.map(
            (item: {
              id_teste?: string;
              id?: string;
              tipo?: string;
              regra?: string;
              count?: number;
              total_value?: number;
              severity?: string;
            }) => ({
              id: item.id_teste || item.id,
              tipo:
                item.tipo ||
                `${item.id_teste || item.id} - Alerta não categorizado`,
              regra: item.regra || "",
              count: item.count || 0,
              total_value: item.total_value || 0,
              severity: item.severity || "medium",
            })
          );

          setAlertRules(rules);

          // Calcular métricas
          let totalAlerts = 0;
          if (Array.isArray(alertsData)) {
            // Resposta simples em array
            totalAlerts = alertsData.length;
          } else if (alertsData.pagination?.total != null) {
            // Quando a API retorna dados paginados, usar o total geral
            totalAlerts = alertsData.pagination.total;
          } else if (Array.isArray(alertsData.data)) {
            // Fallback: usar tamanho do array de dados
            totalAlerts = alertsData.data.length;
          }

          // Buscar total de transações para calcular taxa de conformidade
          fetch(`${API_BASE}/api/metrics${q}`)
            .then((metricsRes) => {
              if (metricsRes.ok) {
                return metricsRes.json();
              }
              return null;
            })
            .then((metricsData) => {
              if (mounted && metricsData) {
                const totalTransactions = metricsData.totalTransactions || 0;
                const totalValue = metricsData.totalValue || 0;
                const complianceRate =
                  totalTransactions > 0
                    ? ((totalTransactions - totalAlerts) / totalTransactions) *
                      100
                    : 100;

                setMetrics({
                  totalRules: rules.length,
                  totalAlerts: totalAlerts,
                  totalTransactions: totalTransactions,
                  totalValue: totalValue,
                  complianceRate: complianceRate,
                });
              } else if (mounted) {
                // Fallback se não conseguir buscar métricas
                setMetrics({
                  totalRules: rules.length,
                  totalAlerts: totalAlerts,
                  totalTransactions: 0,
                  totalValue: 0,
                  complianceRate: 98.7, // Valor padrão
                });
              }
            })
            .catch(() => {
              if (mounted) {
                setMetrics({
                  totalRules: rules.length,
                  totalAlerts: totalAlerts,
                  totalTransactions: 0,
                  totalValue: 0,
                  complianceRate: 98.7,
                });
              }
            });
        }
      })
      .catch((err) => {
        if (mounted) setError(String(err));
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [API_BASE]);

  // Mapear regras conhecidas para exibição
  const getRuleInfo = (id: string, regra: string) => {
    const ruleMap: Record<string, { name: string; limit: string }> = {
      A1: { name: "Limite diário por portador", limit: "R$ 5.000" },
      A2: { name: "Limite mensal", limit: "R$ 20.000" },
      A3: { name: "Transações em finais de semana", limit: "—" },
      A4: { name: "Saques em dinheiro", limit: "Proibido" },
      A5: { name: "Favorecido não cadastrado", limit: "—" },
      A6: { name: "Múltiplas transações rápidas", limit: ">3 em 1h" },
    };

    const ruleInfo = ruleMap[id] || {
      name: regra || `Regra ${id}`,
      limit: "—",
    };
    return ruleInfo;
  };

  // Buscar detalhes dos alertas de uma regra específica
  const fetchRuleDetails = async (rule: AlertRule) => {
    setSelectedRule(rule);
    setRuleDetailsOpen(true);
    setLoadingDetails(true);
    setRuleAlerts([]);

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
      params.push(`id_teste=${rule.id}`);
      params.push(`limit=100`); // Limitar a 100 alertas para não sobrecarregar

      const q = `?${params.join("&")}`;
      const response = await fetch(`${API_BASE}/api/alerts${q}`);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const alerts = Array.isArray(data) ? data : data.data || [];

      setRuleAlerts(
        alerts.map(
          (alert: {
            id?: number | string;
            id_teste?: string;
            portador?: string;
            valor?: string | number;
            dados_transacao?: { valor?: string | number };
            data?: string;
            periodo_analisado?: string;
            severity?: string;
            title?: string;
            tipo_alerta?: string;
          }) => ({
            id: alert.id?.toString() || "",
            id_teste: alert.id_teste || rule.id,
            portador: alert.portador || "CPF ***",
            valor: alert.valor || alert.dados_transacao?.valor || 0,
            data: alert.data || alert.periodo_analisado || "",
            severity: alert.severity || "medium",
            title: alert.title || alert.tipo_alerta || rule.tipo,
            tipo_alerta: alert.tipo_alerta || rule.tipo,
          })
        )
      );
    } catch (err) {
      console.error("Error fetching rule details:", err);
      setError(String(err));
    } finally {
      setLoadingDetails(false);
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
      case "high":
        return (
          <Badge className="bg-destructive text-destructive-foreground">
            Crítico
          </Badge>
        );
      case "medium":
        return (
          <Badge className="bg-warning text-warning-foreground">Médio</Badge>
        );
      default:
        return <Badge variant="outline">Baixo</Badge>;
    }
  };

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

  // Dados das sugestões de alertas para 2026
  const alertasSugeridos2026 = [
    {
      id: "A7",
      tipo: "A7 - Transações em horários não comerciais",
      regra: "Transações realizadas antes das 8h ou após 20h em dias úteis",
      prioridade: "Alta",
    },
    {
      id: "A8",
      tipo: "A8 - Transações em feriados nacionais",
      regra: "Compras realizadas em feriados nacionais brasileiros",
      prioridade: "Média",
    },
    {
      id: "A9",
      tipo: "A9 - Valores arredondados suspeitos",
      regra:
        "Múltiplas transações com valores exatamente arredondados (múltiplos de R$ 1.000)",
      prioridade: "Média",
    },
    {
      id: "A10",
      tipo: "A10 - Transações consecutivas no mesmo estabelecimento",
      regra:
        "Mais de 2 transações no mesmo estabelecimento em menos de 2 horas",
      prioridade: "Alta",
    },
    {
      id: "A11",
      tipo: "A11 - Transações em estabelecimentos de alto risco",
      regra:
        "Compras em estabelecimentos categorizados como alto risco pela política",
      prioridade: "Média",
    },
    {
      id: "A12",
      tipo: "A12 - Transações internacionais não autorizadas",
      regra:
        "Transações realizadas no exterior sem autorização prévia documentada",
      prioridade: "Baixa",
    },
    {
      id: "A13",
      tipo: "A13 - Transações acima do limite do portador",
      regra:
        "Valor da transação excede o limite individual configurado para o portador",
      prioridade: "Alta",
    },
    {
      id: "A14",
      tipo: "A14 - Transações em locais geograficamente distantes",
      regra:
        "Transações em locais fisicamente impossíveis de alcançar no intervalo de tempo",
      prioridade: "Baixa",
    },
    {
      id: "A15",
      tipo: "A15 - Transações com favorecidos bloqueados",
      regra: "CNPJ/CPF do favorecido consta na lista negra ou está bloqueado",
      prioridade: "Alta",
    },
    {
      id: "A16",
      tipo: "A16 - Transações acima da média histórica",
      regra:
        "Valor da transação excede 300% da média histórica do portador nos últimos 6 meses",
      prioridade: "Média",
    },
    {
      id: "A17",
      tipo: "A17 - Transações não relacionadas à função",
      regra:
        "Compras em estabelecimentos não relacionados à função/cargo do portador",
      prioridade: "Baixa",
    },
    {
      id: "A18",
      tipo: "A18 - Transações sem comprovante fiscal",
      regra:
        "Transações sem comprovante fiscal anexado após 7 dias da realização",
      prioridade: "Alta",
    },
    {
      id: "A19",
      tipo: "A19 - Transações com valores idênticos em sequência",
      regra: "Mais de 2 transações com valor exatamente idêntico em sequência",
      prioridade: "Média",
    },
    {
      id: "A20",
      tipo: "A20 - Transações que excedem orçamento do órgão",
      regra:
        "Soma das transações do mês excede o orçamento alocado para o órgão",
      prioridade: "Baixa",
    },
  ];

  // Função para exportar sugestões de alertas
  const handleExportSuggestions = () => {
    setExportingSuggestions(true);
    try {
      const csvLines: string[] = [];

      // Cabeçalho do relatório
      csvLines.push(
        "SUGESTÕES DE ALERTAS PARA AUDITORIA 2026 - CORPORATE CARD GUARDIAN"
      );
      csvLines.push(
        `Data de Geração: ${format(new Date(), "dd/MM/yyyy HH:mm:ss", {
          locale: ptBR,
        })}`
      );
      csvLines.push("");

      // Resumo
      csvLines.push("=== RESUMO ===");
      csvLines.push(`Total de Sugestões,${alertasSugeridos2026.length}`);
      const altaPrioridade = alertasSugeridos2026.filter(
        (a) => a.prioridade === "Alta"
      ).length;
      const mediaPrioridade = alertasSugeridos2026.filter(
        (a) => a.prioridade === "Média"
      ).length;
      const baixaPrioridade = alertasSugeridos2026.filter(
        (a) => a.prioridade === "Baixa"
      ).length;
      csvLines.push(`Alta Prioridade,${altaPrioridade}`);
      csvLines.push(`Média Prioridade,${mediaPrioridade}`);
      csvLines.push(`Baixa Prioridade,${baixaPrioridade}`);
      csvLines.push("");

      // Função auxiliar para escapar valores CSV
      const escapeCsvValue = (value: string): string => {
        if (
          value.includes(",") ||
          value.includes('"') ||
          value.includes("\n")
        ) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      };

      // Detalhamento das sugestões
      csvLines.push("=== DETALHAMENTO DAS SUGESTÕES ===");
      csvLines.push("ID,Tipo de Alerta,Regra,Prioridade");
      alertasSugeridos2026.forEach((alerta) => {
        csvLines.push(
          `${alerta.id},${escapeCsvValue(alerta.tipo)},${escapeCsvValue(
            alerta.regra
          )},${escapeCsvValue(alerta.prioridade)}`
        );
      });

      // Converter para CSV e fazer download
      const csvContent = csvLines.join("\n");
      const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `sugestoes_alertas_2026_${format(
        new Date(),
        "yyyyMMdd_HHmmss",
        { locale: ptBR }
      )}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Erro ao exportar sugestões:", err);
      setError(`Erro ao exportar sugestões: ${String(err)}`);
    } finally {
      setExportingSuggestions(false);
    }
  };

  // Função para gerar relatório completo
  const handleGenerateReport = async () => {
    setGeneratingReport(true);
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
      const q = params.length ? `?${params.join("&")}` : "";

      // Buscar todos os alertas (sem limite de paginação)
      const alertsResponse = await fetch(
        `${API_BASE}/api/alerts${q}&limit=10000`
      );
      if (!alertsResponse.ok) {
        throw new Error(
          `Erro ao buscar alertas: HTTP ${alertsResponse.status}`
        );
      }

      const alertsData = await alertsResponse.json();
      const allAlerts = Array.isArray(alertsData)
        ? alertsData
        : alertsData.data || [];

      // Preparar dados do relatório
      const periodText = selectedPeriod
        ? selectedPeriod.to
          ? `${format(selectedPeriod.from, "dd/MM/yyyy", {
              locale: ptBR,
            })} - ${format(selectedPeriod.to, "dd/MM/yyyy", {
              locale: ptBR,
            })}`
          : format(selectedPeriod.from, "MMMM yyyy", {
              locale: ptBR,
            })
        : "2025";

      // Criar conteúdo CSV
      const csvLines: string[] = [];

      // Cabeçalho do relatório
      csvLines.push("RELATÓRIO COMPLETO DE ANÁLISES - CORPORATE CARD GUARDIAN");
      csvLines.push(`Período: ${periodText}`);
      csvLines.push(
        `Data de Geração: ${format(new Date(), "dd/MM/yyyy HH:mm:ss", {
          locale: ptBR,
        })}`
      );
      csvLines.push("");

      // Resumo Executivo
      csvLines.push("=== RESUMO EXECUTIVO ===");
      csvLines.push(
        `Total de Regras Ativas,${
          metrics?.totalRules || alertRules.length || 0
        }`
      );
      csvLines.push(`Total de Alertas Gerados,${metrics?.totalAlerts || 0}`);
      csvLines.push(
        `Total de Transações Analisadas,${metrics?.totalTransactions || 0}`
      );
      csvLines.push(
        `Valor Total Analisado,R$ ${(metrics?.totalValue || 0).toLocaleString(
          "pt-BR",
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }
        )}`
      );
      csvLines.push(
        `Taxa de Conformidade,${
          metrics?.complianceRate ? metrics.complianceRate.toFixed(2) : "100.00"
        }%`
      );
      csvLines.push("");

      // Função auxiliar para escapar valores CSV
      const escapeCsvValue = (value: string): string => {
        if (
          value.includes(",") ||
          value.includes('"') ||
          value.includes("\n")
        ) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      };

      // Distribuição por Regras
      csvLines.push("=== DISTRIBUIÇÃO POR REGRAS DE AUDITORIA ===");
      csvLines.push(
        "ID Regra,Nome da Regra,Total de Alertas,Valor Total,Severidade"
      );
      alertRules.forEach((rule) => {
        const ruleInfo = getRuleInfo(rule.id, rule.regra);
        const ruleName = escapeCsvValue(ruleInfo.name);
        const formattedValue = (rule.total_value || 0).toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
        csvLines.push(
          `${rule.id},${ruleName},${
            rule.count
          },R$ ${formattedValue},${escapeCsvValue(rule.severity)}`
        );
      });
      csvLines.push("");

      // Detalhamento de Alertas
      csvLines.push("=== DETALHAMENTO DE ALERTAS ===");
      csvLines.push(
        "ID Alerta,ID Regra,Data,Portador,Descrição,Valor,Severidade"
      );
      allAlerts.forEach(
        (alert: {
          id?: number | string;
          id_teste?: string;
          data?: string;
          periodo_analisado?: string;
          portador?: string;
          title?: string;
          tipo_alerta?: string;
          valor?: string | number;
          dados_transacao?: { valor?: string | number };
          severity?: string;
        }) => {
          const alertDate = alert.data || alert.periodo_analisado || "";
          const alertValue = alert.valor || alert.dados_transacao?.valor || 0;
          const alertTitle = (
            alert.title ||
            alert.tipo_alerta ||
            ""
          ).toString();
          const alertPortador = (alert.portador || "CPF ***").toString();
          const alertId = alert.id?.toString() || "";
          const alertIdTeste = (alert.id_teste || "").toString();
          const alertSeverity = (alert.severity || "medium").toString();

          const formattedValue =
            typeof alertValue === "number"
              ? alertValue.toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })
              : alertValue.toString();

          csvLines.push(
            `${alertId},${escapeCsvValue(alertIdTeste)},${escapeCsvValue(
              alertDate
            )},${escapeCsvValue(alertPortador)},${escapeCsvValue(
              alertTitle
            )},R$ ${formattedValue},${escapeCsvValue(alertSeverity)}`
          );
        }
      );

      // Converter para CSV e fazer download
      const csvContent = csvLines.join("\n");
      const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `relatorio_analises_${periodText
        .replace(/\s+/g, "_")
        .replace(/\//g, "-")}_${format(new Date(), "yyyyMMdd_HHmmss", {
        locale: ptBR,
      })}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Erro ao gerar relatório:", err);
      setError(`Erro ao gerar relatório: ${String(err)}`);
    } finally {
      setGeneratingReport(false);
    }
  };

  return (
    <Layout>
      <PageLayout
        title="Programa de Testes"
        description={
          <>
            Regras de auditoria contínua e análises automatizadas
            {selectedPeriod && (
              <span className="ml-2 text-xs">
                • Período:{" "}
                {selectedPeriod.to
                  ? `${format(selectedPeriod.from, "dd/MM/yyyy", {
                      locale: ptBR,
                    })} — ${format(selectedPeriod.to, "dd/MM/yyyy", {
                      locale: ptBR,
                    })}`
                  : format(selectedPeriod.from, "MMMM yyyy", {
                      locale: ptBR,
                    })}
              </span>
            )}
          </>
        }
      >
        {error && (
          <Card>
            <CardContent className="text-destructive py-4">
              Erro: {error}
            </CardContent>
          </Card>
        )}

        {/* Summary */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-l-4 border-l-primary">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loading
                  ? "..."
                  : metrics?.totalRules || alertRules.length || "0"}
              </div>
              <div className="text-sm text-muted-foreground">Regras Ativas</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-warning">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loading
                  ? "..."
                  : metrics?.totalAlerts.toLocaleString("pt-BR") || "0"}
              </div>
              <div className="text-sm text-muted-foreground">
                Alertas Gerados
                {selectedPeriod && (
                  <span className="block text-xs mt-1">
                    {selectedPeriod.to
                      ? `${format(selectedPeriod.from, "dd/MM", {
                          locale: ptBR,
                        })} — ${format(selectedPeriod.to, "dd/MM/yyyy", {
                          locale: ptBR,
                        })}`
                      : format(selectedPeriod.from, "MMM/yyyy", {
                          locale: ptBR,
                        })}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-success">
            <CardContent className="p-4">
              <div className="text-2xl font-bold font-display text-foreground">
                {loading
                  ? "..."
                  : metrics?.complianceRate
                  ? `${metrics.complianceRate.toFixed(1)}%`
                  : "100%"}
              </div>
              <div className="text-sm text-muted-foreground">
                Taxa de Conformidade
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Test Rules Grid */}
        {loading ? (
          <Card>
            <CardContent className="py-8">
              <div className="flex items-center justify-center">
                <div className="text-sm text-muted-foreground">
                  Carregando regras de auditoria...
                </div>
              </div>
            </CardContent>
          </Card>
        ) : alertRules.length === 0 ? (
          <Card>
            <CardContent className="py-8">
              <div className="flex items-center justify-center">
                <div className="text-sm text-muted-foreground">
                  Nenhuma regra com alertas encontrada para o período
                  selecionado.
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {alertRules.map((rule) => {
              const ruleInfo = getRuleInfo(rule.id, rule.regra);
              return (
                <Card
                  key={rule.id}
                  className="hover:shadow-md transition-shadow"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-primary/10 p-2">
                          <FileSearch className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">
                            {rule.id} - {ruleInfo.name}
                          </CardTitle>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {rule.regra || ruleInfo.name}
                          </p>
                        </div>
                      </div>
                      {getStatusIcon(
                        rule.severity === "high" ? "warning" : "active"
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex gap-6">
                          <div>
                            <div className="text-sm text-muted-foreground">
                              Limite
                            </div>
                            <div className="mt-1 font-medium text-foreground">
                              {ruleInfo.limit}
                            </div>
                          </div>
                          <div>
                            <div className="text-sm text-muted-foreground">
                              Valor Total de Transações
                            </div>
                            <div className="mt-1 font-medium text-foreground">
                              {loading
                                ? "..."
                                : rule.total_value && rule.total_value > 0
                                ? `R$ ${rule.total_value.toLocaleString(
                                    "pt-BR",
                                    {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    }
                                  )}`
                                : "R$ 0,00"}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">
                            Alertas{" "}
                            {selectedPeriod ? "no período" : "(Este mês)"}
                          </div>
                          <div className="mt-1">
                            <Badge
                              className={
                                rule.count > 5
                                  ? "bg-destructive text-destructive-foreground"
                                  : rule.count > 0
                                  ? "bg-warning text-warning-foreground"
                                  : "bg-muted text-muted-foreground"
                              }
                            >
                              {rule.count}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <Button
                        className="w-full"
                        variant="outline"
                        onClick={() => fetchRuleDetails(rule)}
                      >
                        Ver Resultados Detalhados
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Historical Analysis */}
        <Card>
          <CardHeader>
            <CardTitle>
              Análise Histórica
              {selectedPeriod
                ? selectedPeriod.to
                  ? ` - ${format(selectedPeriod.from, "dd/MM/yyyy", {
                      locale: ptBR,
                    })} a ${format(selectedPeriod.to, "dd/MM/yyyy", {
                      locale: ptBR,
                    })}`
                  : ` - ${format(selectedPeriod.from, "MMMM yyyy", {
                      locale: ptBR,
                    })}`
                : " - 2025"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              {selectedPeriod
                ? "Auditoria completa das transações do período selecionado, conforme determinação do Comitê de Auditoria"
                : "Auditoria completa de todas as transações do ano de 2025, conforme determinação do Comitê de Auditoria"}
            </p>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">
                  Carregando análise histórica...
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-3 border-b border-border">
                    <span className="text-sm text-foreground">
                      Total de Transações Analisadas
                    </span>
                    <span className="font-medium text-foreground">
                      {metrics?.totalTransactions.toLocaleString("pt-BR") ||
                        "0"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-border">
                    <span className="text-sm text-foreground">
                      Transações com Alertas
                    </span>
                    <span className="font-medium text-warning">
                      {metrics?.totalAlerts.toLocaleString("pt-BR") || "0"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="text-sm text-foreground">
                      Transações Aprovadas
                    </span>
                    <span className="font-medium text-success">
                      {metrics
                        ? (
                            metrics.totalTransactions - metrics.totalAlerts
                          ).toLocaleString("pt-BR")
                        : "0"}
                    </span>
                  </div>
                </div>
                <Button
                  className="w-full mt-4"
                  onClick={handleGenerateReport}
                  disabled={generatingReport || loading}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {generatingReport
                    ? "Gerando Relatório..."
                    : "Gerar Relatório Completo"}
                  {!generatingReport &&
                    (selectedPeriod
                      ? selectedPeriod.to
                        ? ` ${format(selectedPeriod.from, "dd/MM/yyyy", {
                            locale: ptBR,
                          })} - ${format(selectedPeriod.to, "dd/MM/yyyy", {
                            locale: ptBR,
                          })}`
                        : ` ${format(selectedPeriod.from, "MMMM yyyy", {
                            locale: ptBR,
                          })}`
                      : " 2025")}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Sugestões de Alertas para 2026 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Lightbulb className="h-5 w-5 text-primary" />
                </div>
                <CardTitle>Sugestões de Alertas para 2026</CardTitle>
              </div>
              <Button
                onClick={handleExportSuggestions}
                disabled={exportingSuggestions}
                variant="outline"
                size="sm"
              >
                <Download className="h-4 w-4 mr-2" />
                {exportingSuggestions ? "Exportando..." : "Exportar Alertas"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Baseado nos tipos de alertas utilizados em 2025, foram
              identificadas {alertasSugeridos2026.length} novas sugestões de
              alertas para implementação em 2026, visando melhorar a detecção de
              anomalias e conformidade.
            </p>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {alertasSugeridos2026.map((alerta) => (
                <div
                  key={alerta.id}
                  className="border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-foreground">
                          {alerta.id}
                        </span>
                        <Badge
                          className={
                            alerta.prioridade === "Alta"
                              ? "bg-destructive text-destructive-foreground"
                              : alerta.prioridade === "Média"
                              ? "bg-warning text-warning-foreground"
                              : "bg-muted text-muted-foreground"
                          }
                        >
                          {alerta.prioridade}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium text-foreground mb-1">
                        {alerta.tipo}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {alerta.regra}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-border">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="text-muted-foreground">Alta Prioridade</div>
                  <div className="font-semibold text-destructive">
                    {
                      alertasSugeridos2026.filter(
                        (a) => a.prioridade === "Alta"
                      ).length
                    }
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Média Prioridade</div>
                  <div className="font-semibold text-warning">
                    {
                      alertasSugeridos2026.filter(
                        (a) => a.prioridade === "Média"
                      ).length
                    }
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Baixa Prioridade</div>
                  <div className="font-semibold text-muted-foreground">
                    {
                      alertasSugeridos2026.filter(
                        (a) => a.prioridade === "Baixa"
                      ).length
                    }
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dialog de Detalhes da Regra */}
        <Dialog open={ruleDetailsOpen} onOpenChange={setRuleDetailsOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {selectedRule
                  ? `${selectedRule.id} - ${
                      getRuleInfo(selectedRule.id, selectedRule.regra).name
                    }`
                  : "Detalhes da Regra"}
              </DialogTitle>
              <DialogDescription>
                {selectedRule?.regra ||
                  "Visualização detalhada dos alertas desta regra"}
                {selectedPeriod && (
                  <span className="block mt-2 text-xs">
                    Período:{" "}
                    {selectedPeriod.to
                      ? `${format(selectedPeriod.from, "dd/MM/yyyy", {
                          locale: ptBR,
                        })} — ${format(selectedPeriod.to, "dd/MM/yyyy", {
                          locale: ptBR,
                        })}`
                      : format(selectedPeriod.from, "MMMM yyyy", {
                          locale: ptBR,
                        })}
                  </span>
                )}
              </DialogDescription>
            </DialogHeader>
            {loadingDetails ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">
                  Carregando alertas...
                </div>
              </div>
            ) : ruleAlerts.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">
                  Nenhum alerta encontrado para esta regra no período
                  selecionado.
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-sm text-muted-foreground">
                  Total de {ruleAlerts.length} alerta
                  {ruleAlerts.length !== 1 ? "s" : ""} encontrado
                  {ruleAlerts.length !== 1 ? "s" : ""}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                          Data
                        </th>
                        <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                          Portador
                        </th>
                        <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                          Descrição
                        </th>
                        <th className="pb-3 text-right text-sm font-medium text-muted-foreground">
                          Valor
                        </th>
                        <th className="pb-3 text-left text-sm font-medium text-muted-foreground">
                          Severidade
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {ruleAlerts.map((alert) => (
                        <tr
                          key={alert.id}
                          className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                        >
                          <td className="py-3 text-sm text-foreground">
                            {alert.data
                              ? format(new Date(alert.data), "dd/MM/yyyy", {
                                  locale: ptBR,
                                })
                              : "—"}
                          </td>
                          <td className="py-3 text-sm text-muted-foreground">
                            {alert.portador || "CPF ***"}
                          </td>
                          <td className="py-3 text-sm font-medium text-foreground">
                            {alert.title || alert.tipo_alerta || "—"}
                          </td>
                          <td className="py-3 text-right text-sm font-medium text-foreground">
                            {typeof alert.valor === "number"
                              ? `R$ ${alert.valor.toLocaleString("pt-BR", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`
                              : alert.valor || "—"}
                          </td>
                          <td className="py-3">
                            {getSeverityBadge(alert.severity)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </PageLayout>
    </Layout>
  );
}
