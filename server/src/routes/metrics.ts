import { Router } from "express";
import { pool } from "../index";

const router = Router();

// Mock data fallback
const mockTransactions = [
  {
    id: 1,
    cpfPortador: "CPF ***123",
    dataTransacao: "2025-01-15T14:30:00",
    favorecido: "Posto Ipiranga",
    cnpjFavorecido: "CNPJ 33.000.167/****-91",
    valor: 350.0,
    tipo: "Compra",
    status: "aprovado",
  },
  {
    id: 2,
    cpfPortador: "CPF ***456",
    dataTransacao: "2025-01-15T16:45:00",
    favorecido: "ATM Banco Central",
    cnpjFavorecido: "CNPJ 00.000.000/****-00",
    valor: 3000.0,
    tipo: "Saque",
    status: "alerta",
  },
  {
    id: 3,
    cpfPortador: "CPF ***789",
    dataTransacao: "2025-01-13T11:20:00",
    favorecido: "Restaurante Gourmet",
    cnpjFavorecido: "CNPJ 12.345.678/****-90",
    valor: 850.0,
    tipo: "Compra",
    status: "alerta",
  },
  {
    id: 4,
    cpfPortador: "CPF ***234",
    dataTransacao: "2025-01-14T09:15:00",
    favorecido: "Hotel Premium",
    cnpjFavorecido: "CNPJ 98.765.432/****-10",
    valor: 2300.0,
    tipo: "Compra",
    status: "aprovado",
  },
  {
    id: 5,
    cpfPortador: "CPF ***567",
    dataTransacao: "2025-01-12T15:30:00",
    favorecido: "Livraria Tech",
    cnpjFavorecido: "CNPJ 11.222.333/****-44",
    valor: 450.0,
    tipo: "Compra",
    status: "aprovado",
  },
];

// GET /api/metrics?from=YYYY-MM-DD&to=YYYY-MM-DD&year=YYYY&month=MM&codigo_orgao_superior=XXX&codigo_orgao=XXX
router.get("/", async (req, res) => {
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

    // Try database first
    try {
      let query = `
        SELECT
          COUNT(*) as total_transactions,
          COALESCE(SUM(valor_transacao), 0) as total_value,
          COUNT(DISTINCT cpf_portador) as portadores
        FROM transparencia.cpgf
      `;

      const params: (string | Date | number)[] = [];
      const conditions: string[] = [];

      const yearNum = year ? parseInt(year) : undefined;
      const monthNum = month ? parseInt(month) : undefined;

      if (from) {
        conditions.push(`data_transacao::date >= $${params.length + 1}`);
        params.push(from);
      }

      if (to) {
        conditions.push(`data_transacao::date <= $${params.length + 1}`);
        params.push(to);
      }

      // Filtro por ano/mês usando campos de índice (ano_extrato / mes_extrato)
      if (yearNum) {
        conditions.push(`ano_extrato = $${params.length + 1}`);
        params.push(yearNum);
      }

      if (monthNum) {
        conditions.push(`mes_extrato = $${params.length + 1}`);
        params.push(monthNum);
      }

      if (codigo_orgao_superior) {
        conditions.push(`codigo_orgao_superior = $${params.length + 1}`);
        params.push(parseInt(codigo_orgao_superior));
      }

      if (codigo_orgao) {
        conditions.push(`codigo_orgao = $${params.length + 1}`);
        params.push(parseInt(codigo_orgao));
      }

      // Quando não há período, limitar aos últimos 3 meses para melhor performance
      if (!from && !to && !year && !month) {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        const defaultFrom = threeMonthsAgo.toISOString().split("T")[0];
        conditions.push(`data_transacao::date >= $${params.length + 1}`);
        params.push(defaultFrom);
      }

      if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(" AND ")}`;
      }

      const result = await pool.query(query, params);
      const data = result.rows[0];

      const totalTransactions = parseInt(data.total_transactions) || 0;
      const totalValue = parseFloat(data.total_value) || 0;
      const ticketAverage = totalTransactions
        ? totalValue / totalTransactions
        : 0;
      const portadores = parseInt(data.portadores) || 0;

      return res.json({
        totalTransactions,
        totalValue,
        ticketAverage,
        portadores,
      });
    } catch (dbError) {
      console.log("Database not available, using mock data");
    }

    // Fallback to mock data
    const parseDate = (s?: string) => (s ? new Date(s) : undefined);
    const fromDate = parseDate(from);
    const toDate = parseDate(to);

    const filtered = mockTransactions.filter((t) => {
      const d = new Date(t.dataTransacao);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });

    const totalTransactions = filtered.length;
    const totalValue = filtered.reduce((sum, t) => sum + (t.valor || 0), 0);
    const ticketAverage = totalTransactions
      ? totalValue / totalTransactions
      : 0;
    const portadores = new Set(filtered.map((t) => t.cpfPortador)).size;

    res.json({
      totalTransactions,
      totalValue,
      ticketAverage,
      portadores,
    });
  } catch (error) {
    console.error("Error fetching metrics:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/metrics/daily?from=YYYY-MM-DD&to=YYYY-MM-DD&year=YYYY&month=MM&codigo_orgao_superior=XXX&codigo_orgao=XXX
router.get("/daily", async (req, res) => {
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

    // Try database first
    try {
      let query = `
        SELECT
          DATE(data_transacao) as date,
          COUNT(*) as count,
          COALESCE(SUM(valor_transacao), 0) as total_value
        FROM transparencia.cpgf
      `;

      const params: (string | Date | number)[] = [];
      const conditions: string[] = [];

      const yearNum = year ? parseInt(year) : undefined;
      const monthNum = month ? parseInt(month) : undefined;

      if (from) {
        conditions.push(`data_transacao::date >= $${params.length + 1}`);
        params.push(from);
      }

      if (to) {
        conditions.push(`data_transacao::date <= $${params.length + 1}`);
        params.push(to);
      }

      // Filtro por ano/mês usando campos de índice (ano_extrato / mes_extrato)
      if (yearNum) {
        conditions.push(`ano_extrato = $${params.length + 1}`);
        params.push(yearNum);
      }

      if (monthNum) {
        conditions.push(`mes_extrato = $${params.length + 1}`);
        params.push(monthNum);
      }

      if (codigo_orgao_superior) {
        conditions.push(`codigo_orgao_superior = $${params.length + 1}`);
        params.push(parseInt(codigo_orgao_superior));
      }

      if (codigo_orgao) {
        conditions.push(`codigo_orgao = $${params.length + 1}`);
        params.push(parseInt(codigo_orgao));
      }

      // Quando não há período, limitar aos últimos 3 meses para melhor performance
      if (!from && !to && !year && !month) {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        const defaultFrom = threeMonthsAgo.toISOString().split("T")[0];
        conditions.push(`data_transacao::date >= $${params.length + 1}`);
        params.push(defaultFrom);
      }

      if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(" AND ")}`;
      }

      query += ` GROUP BY DATE(data_transacao) ORDER BY DATE(data_transacao) ASC`;

      const result = await pool.query(query, params);

      return res.json(
        result.rows.map((row) => ({
          date: row.date,
          count: parseInt(row.count) || 0,
          totalValue: parseFloat(row.total_value) || 0,
        }))
      );
    } catch (dbError) {
      console.log("Database not available, using mock data");
    }

    // Fallback to mock data
    const parseDate = (s?: string) => (s ? new Date(s) : undefined);
    const fromDate = parseDate(from);
    const toDate = parseDate(to);

    const filtered = mockTransactions.filter((t) => {
      const d = new Date(t.dataTransacao);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });

    // Group by date
    const dailyData = filtered.reduce(
      (acc: Record<string, { count: number; totalValue: number }>, t) => {
        const date = new Date(t.dataTransacao).toISOString().split("T")[0];
        if (!acc[date]) {
          acc[date] = { count: 0, totalValue: 0 };
        }
        acc[date].count += 1;
        acc[date].totalValue += t.valor || 0;
        return acc;
      },
      {}
    );

    const result = Object.entries(dailyData)
      .map(([date, data]) => ({
        date,
        count: data.count,
        totalValue: data.totalValue,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json(result);
  } catch (error) {
    console.error("Error fetching daily metrics:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/metrics/monthly
router.get("/monthly", async (req, res) => {
  try {
    // Try database first
    try {
      const query = `
        SELECT
          DATE_TRUNC('month', data_transacao)::date as date,
          COUNT(*) as count,
          COALESCE(SUM(valor_transacao), 0) as total_value
        FROM transparencia.cpgf
        WHERE data_transacao IS NOT NULL
        GROUP BY DATE_TRUNC('month', data_transacao)
        ORDER BY DATE_TRUNC('month', data_transacao) ASC
      `;

      const result = await pool.query(query);

      console.log(`Monthly metrics: Found ${result.rows.length} months`);

      return res.json(
        result.rows.map((row) => {
          // Garantir que a data seja formatada corretamente como YYYY-MM-DD
          let dateStr: string;
          if (row.date instanceof Date) {
            dateStr = row.date.toISOString().split("T")[0];
          } else if (typeof row.date === "string") {
            dateStr = row.date.split("T")[0];
          } else {
            // Se for um objeto date do PostgreSQL
            dateStr = new Date(row.date).toISOString().split("T")[0];
          }

          return {
            date: dateStr,
            count: parseInt(row.count) || 0,
            totalValue: parseFloat(row.total_value) || 0,
          };
        })
      );
    } catch (dbError) {
      console.log("Database not available, using mock data");
    }

    // Fallback to mock data
    const monthlyData = mockTransactions.reduce(
      (acc: Record<string, { count: number; totalValue: number }>, t) => {
        const date = new Date(t.dataTransacao);
        const monthKey = `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}`;
        if (!acc[monthKey]) {
          acc[monthKey] = { count: 0, totalValue: 0 };
        }
        acc[monthKey].count += 1;
        acc[monthKey].totalValue += t.valor || 0;
        return acc;
      },
      {}
    );

    const result = Object.entries(monthlyData)
      .map(([date, data]) => ({
        date: `${date}-01`, // Adiciona dia 01 para formar data completa
        count: data.count,
        totalValue: data.totalValue,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json(result);
  } catch (error) {
    console.error("Error fetching monthly metrics:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/metrics/latest - Buscar o último ano e mês do banco de dados
router.get("/latest", async (req, res) => {
  try {
    try {
      // Buscar o último ano e mês da tabela cpgf
      // Primeiro buscar o último ano, depois o último mês desse ano
      const yearResult = await pool.query(`
        SELECT MAX(ano_extrato) as latest_year
        FROM transparencia.cpgf
        WHERE ano_extrato IS NOT NULL
      `);

      const latestYear = yearResult.rows[0]?.latest_year;

      if (latestYear) {
        // Buscar o último mês desse ano
        const monthResult = await pool.query(`
          SELECT MAX(mes_extrato) as latest_month
          FROM transparencia.cpgf
          WHERE ano_extrato = $1 AND mes_extrato IS NOT NULL
        `, [latestYear]);

        const latestMonth = monthResult.rows[0]?.latest_month;

        if (latestMonth) {
          return res.json({
            year: latestYear.toString(),
            month: latestMonth.toString(),
          });
        }
      }

      // Fallback: buscar do periodo_analisado dos alertas
      const alertResult = await pool.query(`
        SELECT 
          EXTRACT(YEAR FROM periodo_analisado)::integer as latest_year,
          EXTRACT(MONTH FROM periodo_analisado)::integer as latest_month
        FROM transparencia.auditoria_cartao
        WHERE periodo_analisado IS NOT NULL
        ORDER BY periodo_analisado DESC
        LIMIT 1
      `);

      if (alertResult.rows.length > 0 && alertResult.rows[0].latest_year && alertResult.rows[0].latest_month) {
        return res.json({
          year: alertResult.rows[0].latest_year.toString(),
          month: alertResult.rows[0].latest_month.toString(),
        });
      }

      // Se não encontrar nada, retornar ano/mês atual
      const now = new Date();
      return res.json({
        year: now.getFullYear().toString(),
        month: (now.getMonth() + 1).toString(),
      });
    } catch (dbError) {
      console.error("Database error fetching latest year/month:", dbError);
      // Fallback para ano/mês atual
      const now = new Date();
      return res.json({
        year: now.getFullYear().toString(),
        month: (now.getMonth() + 1).toString(),
      });
    }
  } catch (error) {
    console.error("Error in GET /metrics/latest:", error);
    const now = new Date();
    res.json({
      year: now.getFullYear().toString(),
      month: (now.getMonth() + 1).toString(),
    });
  }
});

export default router;
