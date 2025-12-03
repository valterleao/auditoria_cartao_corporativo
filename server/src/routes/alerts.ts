import { Router } from "express";
import { pool } from "../index";

const router = Router();

type Transacao = {
  id: number;
  cpf_portador: string;
  nome_portador: string;
  cnpj_ou_cpf_favorecido: string;
  nome_favorecido: string;
  transacao: string;
  data_transacao: Date | string;
  valor_transacao: string | number;
};

type NovoAlerta = {
  id_teste: string;
  periodo_analisado: string;
  id_cpgf: number;
  cpf_portador_hash: Buffer;
  dados_transacao: Record<string, string | number | undefined>;
  status_alerta: string;
};

type Alert = {
  id: string;
  title: string;
  portador: string;
  valor: string;
  data: string; // YYYY-MM-DD
  severity: string;
};

// Mock data fallback
const mockAlerts = [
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

// GET /api/alerts?from=YYYY-MM-DD&to=YYYY-MM-DD&year=YYYY&month=MM&page=1&limit=50
router.get("/", async (req, res) => {
  try {
    const {
      from,
      to,
      year,
      month,
      page = "1",
      limit = "50",
      id_teste,
      q,
      status,
      severity,
    } = req.query as {
      from?: string;
      to?: string;
      year?: string;
      month?: string;
      page?: string;
      limit?: string;
      id_teste?: string;
      q?: string;
      status?: string;
      severity?: string;
    };

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50;
    const offset = (pageNum - 1) * limitNum;

    // Processar alertas apenas se período for informado
    // Quando não há período, usar apenas alertas já processados (não reprocessar)
    if (from && to) {
      // Processar alertas apenas para o período específico
      await processarAlertas(from, to);
    }
    // Se não há período, não processar - apenas buscar alertas existentes

    // Try database first
    try {
      let query = `
        SELECT DISTINCT ON (ac.id)
          ac.id as id,
          ac.id_teste as id_teste,
          CASE 
            WHEN c.nome_portador IS NOT NULL AND c.nome_portador != '' THEN c.nome_portador
            WHEN c.cpf_portador IS NULL THEN 'Dados Sigilosos'
            ELSE encode(ac.cpf_portador_hash, 'hex')
          END as portador,
          ac.dados_transacao->>'valor' as valor,
          ac.periodo_analisado as data,
          ac.status_alerta,
          CASE
            WHEN ac.status_alerta = 'pendente' THEN 'medium'
            WHEN ac.status_alerta = 'resolvido' THEN 'low'
            WHEN ac.status_alerta NOT IN ('resolvido', 'pendente') AND ac.id_teste IN ('A1', 'A4') THEN 'critical'
            WHEN ac.status_alerta NOT IN ('resolvido', 'pendente') THEN 'high'
            ELSE 'high'
          END as severity,
          ac.dados_transacao->>'favorecido' as title,
          ta.tipo as tipo_alerta
        FROM transparencia.auditoria_cartao ac
        LEFT JOIN transparencia.tipos_alertas ta ON ac.id_teste = ta.id
        LEFT JOIN transparencia.cpgf c ON ac.id_cpgf = c.id
      `;
      const params: (string | Date | number)[] = [];
      const conditions: string[] = [];

      const yearNum = year ? parseInt(year) : undefined;
      const monthNum = month ? parseInt(month) : undefined;

      if (from) {
        conditions.push(`ac.periodo_analisado >= $${params.length + 1}`);
        params.push(from);
      }

      if (to) {
        conditions.push(`ac.periodo_analisado <= $${params.length + 1}`);
        params.push(to);
      }

      if (id_teste) {
        conditions.push(`ac.id_teste = $${params.length + 1}`);
        params.push(id_teste);
      }

      // Busca por texto (portador, regra, valor)
      if (q && typeof q === "string") {
        const ql = q.toLowerCase();
        conditions.push(`(
          LOWER(c.nome_portador) LIKE $${params.length + 1} OR
          LOWER(encode(ac.cpf_portador_hash, 'hex')) LIKE $${params.length + 1} OR
          LOWER(ta.tipo) LIKE $${params.length + 1} OR
          LOWER(ta.regra) LIKE $${params.length + 1} OR
          LOWER(CAST(ac.dados_transacao->>'valor' AS TEXT)) LIKE $${params.length + 1}
        )`);
        params.push(`%${ql}%`);
      }

      // Filtro por status
      if (status && typeof status === "string") {
        conditions.push(`ac.status_alerta = $${params.length + 1}`);
        params.push(status);
      }

      // Filtro por severidade (usando a mesma lógica do cálculo de severity)
      // Critical: A1 e A4 (limite diário e saque) com status não resolvido/pendente
      // High: outros tipos de alerta com status não resolvido/pendente
      // Medium: status pendente
      // Low: status resolvido
      if (severity && typeof severity === "string" && severity !== "all") {
        if (severity === "critical") {
          // Critical: A1 e A4 que não sejam resolvidos ou pendentes
          conditions.push(`(ac.status_alerta IS NULL OR ac.status_alerta NOT IN ('resolvido', 'pendente'))`);
          conditions.push(`ac.id_teste IN ('A1', 'A4')`);
        } else if (severity === "high") {
          // High: outros tipos (não A1, A4) que não sejam resolvidos ou pendentes
          conditions.push(`(ac.status_alerta IS NULL OR ac.status_alerta NOT IN ('resolvido', 'pendente'))`);
          conditions.push(`(ac.id_teste IS NULL OR ac.id_teste NOT IN ('A1', 'A4'))`);
        } else if (severity === "medium") {
          conditions.push(`ac.status_alerta = 'pendente'`);
        } else if (severity === "low") {
          conditions.push(`ac.status_alerta = 'resolvido'`);
        }
      }

      const { codigo_orgao_superior, codigo_orgao } = req.query as {
        codigo_orgao_superior?: string;
        codigo_orgao?: string;
      };

      if (codigo_orgao_superior) {
        conditions.push(`(c.codigo_orgao_superior = $${params.length + 1} OR c.codigo_orgao_superior IS NULL)`);
        params.push(parseInt(codigo_orgao_superior));
      }

      if (codigo_orgao) {
        conditions.push(`(c.codigo_orgao = $${params.length + 1} OR c.codigo_orgao IS NULL)`);
        params.push(parseInt(codigo_orgao));
      }

      // Filtro por ano/mês usando campos de índice (ano_extrato / mes_extrato)
      // Se tem registro em cpgf, usar ano_extrato; se não tem, usar periodo_analisado
      if (yearNum) {
        conditions.push(`(
          (c.ano_extrato IS NOT NULL AND c.ano_extrato = $${params.length + 1}) OR
          (c.ano_extrato IS NULL AND EXTRACT(YEAR FROM ac.periodo_analisado) = $${params.length + 1})
        )`);
        params.push(yearNum);
      }

      if (monthNum) {
        conditions.push(`(
          (c.mes_extrato IS NOT NULL AND c.mes_extrato = $${params.length + 1}) OR
          (c.mes_extrato IS NULL AND EXTRACT(MONTH FROM ac.periodo_analisado) = $${params.length + 1})
        )`);
        params.push(monthNum);
      }

      // Quando não há período nem ano/mês, limitar aos últimos 3 meses para melhor performance
      // Mas incluir alertas com periodo_analisado NULL
      if (!from && !to && !year && !month) {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        const defaultFrom = threeMonthsAgo.toISOString().split("T")[0];
        conditions.push(`(ac.periodo_analisado >= $${params.length + 1} OR ac.periodo_analisado IS NULL)`);
        params.push(defaultFrom);
      }

      if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(" AND ")}`;
      }

      query += ` ORDER BY ac.id DESC`;
      
      // Aplicar ordenação por data após o DISTINCT ON usando subquery
      const finalQuery = `
        SELECT * FROM (
          ${query}
        ) AS distinct_alerts
        ORDER BY data ASC NULLS LAST, id ASC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `;
      
      params.push(limitNum, offset);
      
      const result = await pool.query(finalQuery, params);

      // Buscar total para paginação
      let countQuery = `
        SELECT COUNT(*) as total
        FROM transparencia.auditoria_cartao ac
        LEFT JOIN transparencia.tipos_alertas ta ON ac.id_teste = ta.id
        LEFT JOIN transparencia.cpgf c ON ac.id_cpgf = c.id
      `;
      const countParams: (string | Date | number)[] = [];
      const countConditions: string[] = [];

      if (from) {
        countConditions.push(
          `ac.periodo_analisado >= $${countParams.length + 1}`
        );
        countParams.push(from);
      }

      if (to) {
        countConditions.push(
          `ac.periodo_analisado <= $${countParams.length + 1}`
        );
        countParams.push(to);
      }

      if (id_teste) {
        countConditions.push(`ac.id_teste = $${countParams.length + 1}`);
        countParams.push(id_teste);
      }

      // Busca por texto (portador, regra, valor) - mesma lógica da query principal
      if (q && typeof q === "string") {
        const ql = q.toLowerCase();
        countConditions.push(`(
          LOWER(c.nome_portador) LIKE $${countParams.length + 1} OR
          LOWER(encode(ac.cpf_portador_hash, 'hex')) LIKE $${countParams.length + 1} OR
          LOWER(ta.tipo) LIKE $${countParams.length + 1} OR
          LOWER(ta.regra) LIKE $${countParams.length + 1} OR
          LOWER(CAST(ac.dados_transacao->>'valor' AS TEXT)) LIKE $${countParams.length + 1}
        )`);
        countParams.push(`%${ql}%`);
      }

      // Filtro por status
      if (status && typeof status === "string") {
        countConditions.push(`ac.status_alerta = $${countParams.length + 1}`);
        countParams.push(status);
      }

      // Filtro por severidade (usando a mesma lógica do cálculo de severity)
      // Critical: A1 e A4 (limite diário e saque) com status não resolvido/pendente
      // High: outros tipos de alerta com status não resolvido/pendente
      // Medium: status pendente
      // Low: status resolvido
      if (severity && typeof severity === "string" && severity !== "all") {
        if (severity === "critical") {
          // Critical: A1 e A4 que não sejam resolvidos ou pendentes
          countConditions.push(`(ac.status_alerta IS NULL OR ac.status_alerta NOT IN ('resolvido', 'pendente'))`);
          countConditions.push(`ac.id_teste IN ('A1', 'A4')`);
        } else if (severity === "high") {
          // High: outros tipos (não A1, A4) que não sejam resolvidos ou pendentes
          countConditions.push(`(ac.status_alerta IS NULL OR ac.status_alerta NOT IN ('resolvido', 'pendente'))`);
          countConditions.push(`(ac.id_teste IS NULL OR ac.id_teste NOT IN ('A1', 'A4'))`);
        } else if (severity === "medium") {
          countConditions.push(`ac.status_alerta = 'pendente'`);
        } else if (severity === "low") {
          countConditions.push(`ac.status_alerta = 'resolvido'`);
        }
      }

      if (codigo_orgao_superior) {
        countConditions.push(
          `(c.codigo_orgao_superior = $${countParams.length + 1} OR c.codigo_orgao_superior IS NULL)`
        );
        countParams.push(parseInt(codigo_orgao_superior));
      }

      if (codigo_orgao) {
        countConditions.push(`(c.codigo_orgao = $${countParams.length + 1} OR c.codigo_orgao IS NULL)`);
        countParams.push(parseInt(codigo_orgao));
      }

      // Filtro por ano/mês usando campos de índice (ano_extrato / mes_extrato)
      // Se tem registro em cpgf, usar ano_extrato; se não tem, usar periodo_analisado
      if (yearNum) {
        countConditions.push(`(
          (c.ano_extrato IS NOT NULL AND c.ano_extrato = $${countParams.length + 1}) OR
          (c.ano_extrato IS NULL AND EXTRACT(YEAR FROM ac.periodo_analisado) = $${countParams.length + 1})
        )`);
        countParams.push(yearNum);
      }

      if (monthNum) {
        countConditions.push(`(
          (c.mes_extrato IS NOT NULL AND c.mes_extrato = $${countParams.length + 1}) OR
          (c.mes_extrato IS NULL AND EXTRACT(MONTH FROM ac.periodo_analisado) = $${countParams.length + 1})
        )`);
        countParams.push(monthNum);
      }

      // Quando não há período nem ano/mês, limitar aos últimos 3 meses para melhor performance
      // Mas incluir alertas com periodo_analisado NULL
      if (!from && !to && !year && !month) {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        const defaultFrom = threeMonthsAgo.toISOString().split("T")[0];
        countConditions.push(
          `(ac.periodo_analisado >= $${countParams.length + 1} OR ac.periodo_analisado IS NULL)`
        );
        countParams.push(defaultFrom);
      }

      if (countConditions.length > 0) {
        countQuery += ` WHERE ${countConditions.join(" AND ")}`;
      }

      const countResult = await pool.query(countQuery, countParams);
      const total = parseInt(countResult.rows[0]?.total || "0");

      return res.json({
        data: result.rows.map((row) => ({
          id: row.id,
          id_teste: row.id_teste || "",
          title: row.title || row.tipo_alerta || `Alerta ${row.id_teste}`,
          portador: row.portador || "",
          valor: parseFloat(row.valor || "0"),
          valor_formatado: `R$ ${parseFloat(row.valor || "0").toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`,
          data: row.data,
          severity: row.severity,
          status: row.status_alerta || "pendente",
        })),
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      });
    } catch (dbError) {
      console.log("Database not available, using mock data");
    }

    // Fallback to mock data
    const parseDate = (s?: string) => (s ? new Date(s) : undefined);
    const fromDate = parseDate(from);
    const toDate = parseDate(to);

    const filtered = mockAlerts.filter((a) => {
      const d = new Date(a.data + "T00:00:00");
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });

    const paginated = filtered.slice(offset, offset + limitNum);

    res.json({
      data: paginated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / limitNum),
      },
    });
  } catch (error) {
    console.error("Error fetching alerts:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Função auxiliar para processar alertas
async function processarAlertas(from: string, to: string): Promise<number> {
  try {
    // Buscar tipos de alertas
    const tiposResult = await pool.query(
      "SELECT id, tipo, regra FROM transparencia.tipos_alertas ORDER BY id"
    );
    const tiposAlertas = tiposResult.rows;

    // Buscar transações do período (incluindo id)
    const transacoesQuery = `
      SELECT 
        id,
        cpf_portador,
        nome_portador,
        cnpj_ou_cpf_favorecido,
        nome_favorecido,
        transacao,
        data_transacao,
        valor_transacao
      FROM transparencia.cpgf
      WHERE data_transacao::date >= $1 AND data_transacao::date <= $2
      ORDER BY data_transacao ASC
    `;
    const transacoesResult = await pool.query(transacoesQuery, [from, to]);
    const transacoes = transacoesResult.rows;

    // Verificar quais alertas já existem para o período usando id_cpgf
    const alertasExistentesQuery = `
      SELECT 
        id_teste,
        id_cpgf
      FROM transparencia.auditoria_cartao
      WHERE periodo_analisado >= $1 AND periodo_analisado <= $2
    `;
    const alertasExistentesResult = await pool.query(alertasExistentesQuery, [
      from,
      to,
    ]);
    const alertasExistentes = new Set(
      alertasExistentesResult.rows.map((a) => `${a.id_teste}_${a.id_cpgf}`)
    );

    const novosAlertas: NovoAlerta[] = [];

    // Processar cada tipo de alerta (mesma lógica do endpoint POST)
    for (const tipoAlerta of tiposAlertas) {
      const { id: idTeste } = tipoAlerta;

      switch (idTeste) {
        case "A1": {
          // Agrupar transações por portador e dia
          const portadoresPorDia: Record<
            string,
            Record<string, { total: number; transacoes: Transacao[] }>
          > = {};
          for (const transacao of transacoes) {
            const dataTransacao = new Date(transacao.data_transacao);
            const dataStr = dataTransacao.toISOString().split("T")[0];
            const cpfPortador = transacao.cpf_portador;
            if (!portadoresPorDia[cpfPortador])
              portadoresPorDia[cpfPortador] = {};
            if (!portadoresPorDia[cpfPortador][dataStr]) {
              portadoresPorDia[cpfPortador][dataStr] = {
                total: 0,
                transacoes: [],
              };
            }
            portadoresPorDia[cpfPortador][dataStr].total +=
              parseFloat(transacao.valor_transacao) || 0;
            portadoresPorDia[cpfPortador][dataStr].transacoes.push(transacao);
          }
          for (const [cpfPortador, dias] of Object.entries(portadoresPorDia)) {
            for (const [dataStr, dados] of Object.entries(dias)) {
              if (dados.total > 5000) {
                // Usar a última transação do dia como referência
                const ultimaTransacao = dados.transacoes.sort(
                  (a, b) =>
                    new Date(b.data_transacao).getTime() -
                    new Date(a.data_transacao).getTime()
                )[0];
                const chave = `A1_${ultimaTransacao.id}`;
                if (!alertasExistentes.has(chave)) {
                  novosAlertas.push({
                    id_teste: "A1",
                    periodo_analisado: dataStr, // data_transacao::date
                    id_cpgf: ultimaTransacao.id,
                    cpf_portador_hash: Buffer.from(cpfPortador),
                    dados_transacao: {
                      valor: dados.total.toFixed(2),
                      favorecido: "Limite diário excedido",
                      cpf_portador: cpfPortador,
                      data_transacao: dataStr,
                    },
                    status_alerta: "pendente",
                  });
                }
              }
            }
          }
          break;
        }
        case "A2": {
          // Agrupar transações por portador e mês
          const portadoresPorMes: Record<
            string,
            Record<string, { total: number; transacoes: Transacao[] }>
          > = {};
          for (const transacao of transacoes) {
            const dataTransacao = new Date(transacao.data_transacao);
            const mesAno = `${dataTransacao.getFullYear()}-${String(
              dataTransacao.getMonth() + 1
            ).padStart(2, "0")}`;
            const cpfPortador = transacao.cpf_portador;
            if (!portadoresPorMes[cpfPortador])
              portadoresPorMes[cpfPortador] = {};
            if (!portadoresPorMes[cpfPortador][mesAno]) {
              portadoresPorMes[cpfPortador][mesAno] = {
                total: 0,
                transacoes: [],
              };
            }
            portadoresPorMes[cpfPortador][mesAno].total +=
              parseFloat(transacao.valor_transacao) || 0;
            portadoresPorMes[cpfPortador][mesAno].transacoes.push(transacao);
          }
          for (const [cpfPortador, meses] of Object.entries(portadoresPorMes)) {
            for (const [mesAno, dados] of Object.entries(meses)) {
              if (dados.total > 20000) {
                // Usar a última transação do mês como referência
                const ultimaTransacaoMes = dados.transacoes.sort(
                  (a, b) =>
                    new Date(b.data_transacao).getTime() -
                    new Date(a.data_transacao).getTime()
                )[0];
                const periodoAnalisado = new Date(
                  ultimaTransacaoMes.data_transacao
                )
                  .toISOString()
                  .split("T")[0];
                const chave = `A2_${ultimaTransacaoMes.id}`;
                if (!alertasExistentes.has(chave)) {
                  novosAlertas.push({
                    id_teste: "A2",
                    periodo_analisado: periodoAnalisado, // data_transacao::date da última transação
                    id_cpgf: ultimaTransacaoMes.id,
                    cpf_portador_hash: Buffer.from(cpfPortador),
                    dados_transacao: {
                      valor: dados.total.toFixed(2),
                      favorecido: "Limite mensal excedido",
                      cpf_portador: cpfPortador,
                      data_transacao: periodoAnalisado,
                    },
                    status_alerta: "pendente",
                  });
                }
              }
            }
          }
          break;
        }
        case "A3": {
          for (const transacao of transacoes) {
            const dataTransacao = new Date(transacao.data_transacao);
            const diaSemana = dataTransacao.getDay();
            if (diaSemana === 0 || diaSemana === 6) {
              const dataStr = dataTransacao.toISOString().split("T")[0]; // data_transacao::date
              const chave = `A3_${transacao.id}`;
              if (!alertasExistentes.has(chave)) {
                novosAlertas.push({
                  id_teste: "A3",
                  periodo_analisado: dataStr, // data_transacao::date
                  id_cpgf: transacao.id,
                  cpf_portador_hash: Buffer.from(transacao.cpf_portador),
                  dados_transacao: {
                    valor: parseFloat(transacao.valor_transacao).toFixed(2),
                    favorecido: transacao.nome_favorecido,
                    cnpj_favorecido: transacao.cnpj_ou_cpf_favorecido,
                    cpf_portador: transacao.cpf_portador,
                    data_transacao: dataTransacao.toISOString(),
                  },
                  status_alerta: "pendente",
                });
              }
            }
          }
          break;
        }
        case "A4": {
          for (const transacao of transacoes) {
            if (
              transacao.transacao &&
              transacao.transacao.toLowerCase().includes("saque")
            ) {
              const dataTransacao = new Date(transacao.data_transacao);
              const dataStr = dataTransacao.toISOString().split("T")[0]; // data_transacao::date
              const chave = `A4_${transacao.id}`;
              if (!alertasExistentes.has(chave)) {
                novosAlertas.push({
                  id_teste: "A4",
                  periodo_analisado: dataStr, // data_transacao::date
                  id_cpgf: transacao.id,
                  cpf_portador_hash: Buffer.from(transacao.cpf_portador),
                  dados_transacao: {
                    valor: parseFloat(transacao.valor_transacao).toFixed(2),
                    favorecido:
                      transacao.nome_favorecido || "Saque em dinheiro",
                    cnpj_favorecido: transacao.cnpj_ou_cpf_favorecido,
                    cpf_portador: transacao.cpf_portador,
                    data_transacao: dataTransacao.toISOString(),
                  },
                  status_alerta: "pendente",
                });
              }
            }
          }
          break;
        }
        case "A5": {
          for (const transacao of transacoes) {
            const nomeFavorecido = transacao.nome_favorecido
              ?.toUpperCase()
              .trim();

            // Verificar se o nome_favorecido é 'SEM INFORMACAO' ou 'NAO SE APLICA'
            const nomeInvalido =
              nomeFavorecido === "SEM INFORMACAO" ||
              nomeFavorecido === "NAO SE APLICA";

            if (nomeInvalido) {
              const dataTransacao = new Date(transacao.data_transacao);
              const dataStr = dataTransacao.toISOString().split("T")[0]; // data_transacao::date
              const chave = `A5_${transacao.id}`;
              const cnpjCpf = transacao.cnpj_ou_cpf_favorecido?.replace(
                /\D/g,
                ""
              );
              if (!alertasExistentes.has(chave)) {
                novosAlertas.push({
                  id_teste: "A5",
                  periodo_analisado: dataStr, // data_transacao::date
                  id_cpgf: transacao.id,
                  cpf_portador_hash: Buffer.from(transacao.cpf_portador),
                  dados_transacao: {
                    valor: parseFloat(transacao.valor_transacao).toFixed(2),
                    favorecido: transacao.nome_favorecido,
                    cnpj_favorecido: cnpjCpf,
                    cpf_portador: transacao.cpf_portador,
                    data_transacao: dataTransacao.toISOString(),
                  },
                  status_alerta: "pendente",
                });
              }
            }
          }
          break;
        }
        case "A6": {
          const transacoesPorFavorecido: Record<string, Transacao[]> = {};
          for (const transacao of transacoes) {
            const cnpjCpf = transacao.cnpj_ou_cpf_favorecido;
            if (!transacoesPorFavorecido[cnpjCpf])
              transacoesPorFavorecido[cnpjCpf] = [];
            transacoesPorFavorecido[cnpjCpf].push(transacao);
          }
          for (const [cnpjCpf, transacoesFav] of Object.entries(
            transacoesPorFavorecido
          )) {
            transacoesFav.sort(
              (a, b) =>
                new Date(a.data_transacao).getTime() -
                new Date(b.data_transacao).getTime()
            );
            for (let i = 0; i < transacoesFav.length; i++) {
              const transacaoInicial = transacoesFav[i];
              const dataInicial = new Date(transacaoInicial.data_transacao);
              const umaHoraDepois = new Date(
                dataInicial.getTime() + 60 * 60 * 1000
              );
              const transacoesNoIntervalo = transacoesFav.filter((t) => {
                const dataT = new Date(t.data_transacao);
                return dataT >= dataInicial && dataT <= umaHoraDepois;
              });
              if (transacoesNoIntervalo.length > 3) {
                const dataStr = dataInicial.toISOString().split("T")[0]; // data_transacao::date
                const chave = `A6_${transacaoInicial.id}`;
                if (!alertasExistentes.has(chave)) {
                  novosAlertas.push({
                    id_teste: "A6",
                    periodo_analisado: dataStr, // data_transacao::date
                    id_cpgf: transacaoInicial.id,
                    cpf_portador_hash: Buffer.from(
                      transacaoInicial.cpf_portador
                    ),
                    dados_transacao: {
                      valor: String(
                        transacoesNoIntervalo
                          .reduce(
                            (sum, t) =>
                              sum +
                              (parseFloat(String(t.valor_transacao)) || 0),
                            0
                          )
                          .toFixed(2)
                      ),
                      favorecido: transacaoInicial.nome_favorecido,
                      cnpj_favorecido: cnpjCpf,
                      cpf_portador: transacaoInicial.cpf_portador,
                      data_transacao: dataInicial.toISOString(),
                      quantidade_transacoes: transacoesNoIntervalo.length,
                    },
                    status_alerta: "pendente",
                  });
                  i += transacoesNoIntervalo.length - 1;
                }
              }
            }
          }
          break;
        }
      }
    }

    // Inserir novos alertas
    if (novosAlertas.length > 0) {
      const insertQuery = `
        INSERT INTO transparencia.auditoria_cartao 
        (id_teste, periodo_analisado, id_cpgf, cpf_portador_hash, dados_transacao, status_alerta)
        VALUES ($1, $2, $3, $4, $5, $6)
      `;
      for (const alerta of novosAlertas) {
        await pool.query(insertQuery, [
          alerta.id_teste,
          alerta.periodo_analisado,
          alerta.id_cpgf,
          alerta.cpf_portador_hash,
          JSON.stringify(alerta.dados_transacao),
          alerta.status_alerta,
        ]);
      }
    }

    return novosAlertas.length;
  } catch (error) {
    console.error("Error processing alerts:", error);
    return 0;
  }
}

// GET /api/alerts/distribution?from=YYYY-MM-DD&to=YYYY-MM-DD&year=YYYY&month=MM&codigo_orgao_superior=XXX&codigo_orgao=XXX
router.get("/distribution", async (req, res) => {
  try {
    const { from, to, year, month, codigo_orgao_superior, codigo_orgao } =
      req.query as {
        from?: string;
        to?: string;
        year?: string;
        month?: string;
        codigo_orgao_superior?: string;
        codigo_orgao?: string;
      };

    // Processar alertas apenas se período for informado
    // Quando não há período, usar apenas alertas já processados (não reprocessar)
    if (from && to) {
      await processarAlertas(from, to);
    }
    // Se não há período, não processar - apenas buscar alertas existentes

    // Try database first
    try {
      // Buscar distribuição de alertas com LEFT JOIN para incluir todos os tipos
      // Usar subquery para evitar contar duplicatas devido ao JOIN com cpgf
      let query = `
        SELECT
          ta.id as id_teste,
          ta.tipo as tipo,
          ta.regra as regra,
          COALESCE(alert_counts.count, 0) as count,
          COALESCE(alert_counts.total_value, 0) as total_value,
          CASE
            WHEN COALESCE(alert_counts.count, 0) = 0 THEN 'low'
            WHEN COALESCE(alert_counts.pending_count, 0)::float / NULLIF(alert_counts.count, 0) >= 0.7 THEN 'high'
            WHEN COALESCE(alert_counts.pending_count, 0)::float / NULLIF(alert_counts.count, 0) >= 0.4 THEN 'medium'
            ELSE 'low'
          END as severity
        FROM transparencia.tipos_alertas ta
        LEFT JOIN (
          SELECT 
            ac.id_teste,
            COUNT(*) as count,
            SUM((ac.dados_transacao->>'valor')::numeric) as total_value,
            COUNT(CASE WHEN ac.status_alerta = 'pendente' THEN 1 END) as pending_count
          FROM (
            SELECT DISTINCT ON (ac.id)
              ac.id,
              ac.id_teste,
              ac.dados_transacao,
              ac.status_alerta,
              ac.periodo_analisado
            FROM transparencia.auditoria_cartao ac
            LEFT JOIN transparencia.cpgf c ON ac.id_cpgf = c.id
            WHERE 1=1
      `;
      const params: (string | Date | number)[] = [];
      const conditions: string[] = [];

      const yearNum = year ? parseInt(year) : undefined;
      const monthNum = month ? parseInt(month) : undefined;

      if (from) {
        conditions.push(
          `(ac.periodo_analisado >= $${
            params.length + 1
          } OR ac.periodo_analisado IS NULL)`
        );
        params.push(from);
      }

      if (to) {
        conditions.push(
          `(ac.periodo_analisado <= $${
            params.length + 1
          } OR ac.periodo_analisado IS NULL)`
        );
        params.push(to);
      }

      if (codigo_orgao_superior) {
        conditions.push(
          `(c.codigo_orgao_superior = $${
            params.length + 1
          } OR c.codigo_orgao_superior IS NULL)`
        );
        params.push(parseInt(codigo_orgao_superior));
      }

      if (codigo_orgao) {
        conditions.push(
          `(c.codigo_orgao = $${params.length + 1} OR c.codigo_orgao IS NULL)`
        );
        params.push(parseInt(codigo_orgao));
      }

      // Filtros por ano/mês usando campos de índice da cpgf
      // Se tem registro em cpgf, usar ano_extrato; se não tem, usar periodo_analisado
      if (yearNum) {
        conditions.push(
          `((c.ano_extrato IS NOT NULL AND c.ano_extrato = $${params.length + 1}) OR
            (c.ano_extrato IS NULL AND EXTRACT(YEAR FROM ac.periodo_analisado) = $${params.length + 1}))`
        );
        params.push(yearNum);
      }

      if (monthNum) {
        conditions.push(
          `((c.mes_extrato IS NOT NULL AND c.mes_extrato = $${params.length + 1}) OR
            (c.mes_extrato IS NULL AND EXTRACT(MONTH FROM ac.periodo_analisado) = $${params.length + 1}))`
        );
        params.push(monthNum);
      }

      // Quando não há período nem ano/mês, limitar aos últimos 3 meses para melhor performance
      if (!from && !to && !year && !month) {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        const defaultFrom = threeMonthsAgo.toISOString().split("T")[0];
        conditions.push(
          `(ac.periodo_analisado >= $${
            params.length + 1
          } OR ac.periodo_analisado IS NULL)`
        );
        params.push(defaultFrom);
      }

      if (conditions.length > 0) {
        query += ` AND ${conditions.join(" AND ")}`;
      }

      query += `
            ORDER BY ac.id
          ) ac
          GROUP BY ac.id_teste
        ) alert_counts ON ta.id = alert_counts.id_teste
        ORDER BY ta.id ASC
      `;

      const result = await pool.query(query, params);

      // A query já retorna os dados agrupados corretamente
      return res.json(
        result.rows
          .filter((row) => parseInt(row.count) > 0) // Filtrar apenas tipos com alertas
          .map((row) => ({
            id_teste: row.id_teste,
            tipo: row.tipo || `${row.id_teste} - Alerta não categorizado`,
            regra: row.regra || "",
            count: parseInt(row.count) || 0,
            total_value: parseFloat(row.total_value) || 0,
            severity: row.severity || "medium",
          }))
      );
    } catch (dbError) {
      console.log("Database not available, using mock data");
    }

    // Fallback to mock data
    const parseDate = (s?: string) => (s ? new Date(s) : undefined);
    const fromDate = parseDate(from);
    const toDate = parseDate(to);

    const filtered = mockAlerts.filter((a) => {
      const d = new Date(a.data + "T00:00:00");
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });

    // Agrupar por tipo de alerta
    const distribution = filtered.reduce(
      (acc: Record<string, number>, alert) => {
        acc[alert.id] = (acc[alert.id] || 0) + 1;
        return acc;
      },
      {}
    );

    res.json(
      Object.entries(distribution).map(([id_teste, count]) => {
        const alert = mockAlerts.find((a) => a.id === id_teste);
        // Extrair valor do mock alert (formato "R$ X.XXX,XX")
        const valorStr = alert?.valor?.replace(/[R$\s.]/g, "").replace(",", ".") || "0";
        const totalValue = parseFloat(valorStr) || 0;
        return {
          id_teste,
          count,
          total_value: totalValue * count, // Aproximação: valor por alerta * quantidade
          severity: alert?.severity || "medium",
        };
      })
    );
  } catch (error) {
    console.error("Error fetching alert distribution:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/alerts/acoes-tomadas - Buscar lista de ações tomadas
// IMPORTANTE: Esta rota deve vir ANTES da rota /:id para evitar conflito
router.get("/acoes-tomadas", async (req, res) => {
  try {
    try {
      console.log("Buscando ações tomadas da tabela acao_tomada...");
      const result = await pool.query(`
        SELECT id_acao, nome_acao
        FROM transparencia.acao_tomada
        ORDER BY nome_acao ASC
      `);

      console.log(`Encontradas ${result.rows.length} ações tomadas`);
      const acoes = result.rows.map((row) => ({
        id: row.id_acao,
        nome: row.nome_acao,
      }));

      console.log("Ações retornadas:", acoes);
      return res.json(acoes);
    } catch (dbError) {
      console.error("Database error fetching acoes-tomadas:", dbError);
      return res.status(500).json({
        error: "Erro ao buscar ações tomadas",
        details: String(dbError),
      });
    }
  } catch (error) {
    console.error("Error in GET /alerts/acoes-tomadas:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/alerts/:id - Buscar detalhes de um alerta específico
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    try {
      const result = await pool.query(
        `
        SELECT
          ac.id as id,
          ac.id_teste as id_teste,
          ac.status_alerta,
          ac.periodo_analisado as data,
          ac.dados_transacao,
          ac.responsavel,
          ac.data_resolucao,
          ac.acao_tomada,
          CASE 
            WHEN c.nome_portador IS NOT NULL AND c.nome_portador != '' THEN c.nome_portador
            WHEN c.cpf_portador IS NULL THEN 'Dados Sigilosos'
            ELSE encode(ac.cpf_portador_hash, 'hex')
          END as portador,
          c.cpf_portador,
          c.nome_portador,
          c.cnpj_ou_cpf_favorecido as cnpj_favorecido,
          c.nome_favorecido,
          c.valor_transacao,
          c.data_transacao,
          c.transacao as tipo_transacao,
          ta.tipo as tipo_alerta,
          ta.regra as regra
        FROM transparencia.auditoria_cartao ac
        LEFT JOIN transparencia.tipos_alertas ta ON ac.id_teste = ta.id
        LEFT JOIN transparencia.cpgf c ON ac.id_cpgf = c.id
        WHERE ac.id = $1
        `,
        [parseInt(id)]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Alerta não encontrado" });
      }

      const row = result.rows[0];
      return res.json({
        id: row.id,
        id_teste: row.id_teste || "",
        status: row.status_alerta || "pendente",
        data: row.data,
        portador: row.portador || "",
        valor: parseFloat(row.dados_transacao?.valor || row.valor_transacao || "0"),
        valor_formatado: `R$ ${parseFloat(row.dados_transacao?.valor || row.valor_transacao || "0").toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        title: row.dados_transacao?.favorecido || row.tipo_alerta || `Alerta ${row.id_teste}`,
        tipo_alerta: row.tipo_alerta,
        regra: row.regra,
        dados_transacao: row.dados_transacao,
        responsavel: row.responsavel || null,
        data_resolucao: row.data_resolucao ? row.data_resolucao.toISOString() : null,
        acao_tomada: row.acao_tomada || null,
        transacao: {
          cpf_portador: row.cpf_portador,
          nome_portador: row.nome_portador,
          cnpj_favorecido: row.cnpj_favorecido,
          nome_favorecido: row.nome_favorecido,
          valor: row.valor_transacao,
          data: row.data_transacao,
          tipo: row.tipo_transacao,
        },
      });
    } catch (dbError) {
      console.error("Database error fetching alert:", dbError);
      return res.status(500).json({
        error: "Erro ao buscar alerta",
        details: String(dbError),
      });
    }
  } catch (error) {
    console.error("Error in GET /alerts/:id:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/alerts/process?from=YYYY-MM-DD&to=YYYY-MM-DD
// Processa e grava alertas baseados nas regras da tabela tipos_alertas
router.post("/process", async (req, res) => {
  try {
    const { from, to } = req.query as { from?: string; to?: string };

    if (!from || !to) {
      return res
        .status(400)
        .json({ error: "Parâmetros 'from' e 'to' são obrigatórios" });
    }

    try {
      const novosAlertas = await processarAlertas(from, to);
      return res.json({
        success: true,
        novosAlertas,
        message: `${novosAlertas} novos alertas processados e gravados`,
      });
    } catch (dbError) {
      console.error("Error processing alerts:", dbError);
      return res
        .status(500)
        .json({ error: "Erro ao processar alertas", details: String(dbError) });
    }
  } catch (error) {
    console.error("Error in process endpoint:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/alerts/:id - Atualizar status do alerta
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status, responsavel, acao_tomada } = req.body as {
      status?: string;
      responsavel?: string;
      acao_tomada?: string;
    };

    if (!status) {
      return res.status(400).json({ error: "Status é obrigatório" });
    }

    const validStatuses = ["pendente", "em_analise", "resolvido"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: `Status inválido. Valores permitidos: ${validStatuses.join(", ")}`,
      });
    }

    // Se status for resolvido, validar campos obrigatórios
    if (status === "resolvido") {
      if (!responsavel) {
        return res.status(400).json({
          error: "Responsável é obrigatório quando status é resolvido",
        });
      }
      if (!acao_tomada) {
        return res.status(400).json({
          error: "Ação tomada é obrigatória quando status é resolvido",
        });
      }
    }

    // Se status for em_analise, validar responsavel
    if (status === "em_analise") {
      if (!responsavel) {
        return res.status(400).json({
          error: "Responsável é obrigatório quando status é em_analise",
        });
      }
    }

    try {
      let query: string;
      let params: (string | number)[];

      if (status === "resolvido") {
        // Atualizar status, responsavel, data_resolucao e acao_tomada
        query = `UPDATE transparencia.auditoria_cartao 
                 SET status_alerta = $1,
                     responsavel = $2,
                     data_resolucao = NOW(),
                     acao_tomada = $3
                 WHERE id = $4 
                 RETURNING id, status_alerta, responsavel, data_resolucao, acao_tomada`;
        params = [status, responsavel, acao_tomada, parseInt(id)];
      } else if (status === "em_analise") {
        // Atualizar status, responsavel e data_resolucao
        query = `UPDATE transparencia.auditoria_cartao 
                 SET status_alerta = $1,
                     responsavel = $2,
                     data_resolucao = NOW()
                 WHERE id = $3 
                 RETURNING id, status_alerta, responsavel, data_resolucao`;
        params = [status, responsavel, parseInt(id)];
      } else {
        // Para outros status (pendente), apenas atualizar o status
        query = `UPDATE transparencia.auditoria_cartao 
                 SET status_alerta = $1 
                 WHERE id = $2 
                 RETURNING id, status_alerta`;
        params = [status, parseInt(id)];
      }

      const result = await pool.query(query, params);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Alerta não encontrado" });
      }

      return res.json({
        success: true,
        id: result.rows[0].id,
        status: result.rows[0].status_alerta,
        responsavel: result.rows[0].responsavel || null,
        data_resolucao: result.rows[0].data_resolucao || null,
        acao_tomada: result.rows[0].acao_tomada || null,
      });
    } catch (dbError) {
      console.error("Database error updating alert:", dbError);
      return res.status(500).json({
        error: "Erro ao atualizar alerta",
        details: String(dbError),
      });
    }
  } catch (error) {
    console.error("Error in PUT /alerts/:id:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/alerts/reprocess-a5
// Reprocessa todos os alertas A5 com a nova regra para todas as transações disponíveis
router.post("/reprocess-a5", async (req, res) => {
  try {
    // Remover todos os alertas A5 existentes antes de reprocessar
    await pool.query(
      "DELETE FROM transparencia.auditoria_cartao WHERE id_teste = 'A5'"
    );
    console.log("Alertas A5 antigos removidos");

    // Buscar intervalo de datas disponível
    const minMaxQuery = `
      SELECT 
        MIN(data_transacao::date) as min_date,
        MAX(data_transacao::date) as max_date
      FROM transparencia.cpgf
    `;
    const minMaxResult = await pool.query(minMaxQuery);

    if (!minMaxResult.rows[0]?.min_date || !minMaxResult.rows[0]?.max_date) {
      return res.status(404).json({
        error: "Nenhuma transação encontrada no banco de dados",
      });
    }

    const minDate = minMaxResult.rows[0].min_date.toISOString().split("T")[0];
    const maxDate = minMaxResult.rows[0].max_date.toISOString().split("T")[0];

    console.log(
      `Reprocessando alertas A5 para o período: ${minDate} até ${maxDate}`
    );

    // Processar alertas para todo o período
    const novosAlertas = await processarAlertas(minDate, maxDate);

    // Contar quantos alertas A5 foram criados
    const countQuery = `
      SELECT COUNT(*) as total
      FROM transparencia.auditoria_cartao
      WHERE id_teste = 'A5'
    `;
    const countResult = await pool.query(countQuery);
    const totalA5 = parseInt(countResult.rows[0]?.total || "0");

    return res.json({
      success: true,
      message: `Alertas A5 reprocessados com sucesso`,
      periodo: {
        from: minDate,
        to: maxDate,
      },
      novosAlertasProcessados: novosAlertas,
      totalAlertasA5: totalA5,
    });
  } catch (error) {
    console.error("Error reprocessing A5 alerts:", error);
    res.status(500).json({
      error: "Erro ao reprocessar alertas A5",
      details: String(error),
    });
  }
});

export default router;
