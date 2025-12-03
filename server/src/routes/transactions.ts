import { Router } from "express";
import { pool } from "../index";

export type Transaction = {
  id: number;
  cpfPortador: string;
  dataTransacao: string; // ISO
  favorecido: string;
  cnpjFavorecido: string;
  valor: number;
  tipo: string;
  status: string;
};

const router = Router();

// In-memory store seeded with sample data similar to frontend
export let transactions: Transaction[] = [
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

// List transactions, optional query `q` (search in portador/favorecido) and `status`
router.get("/", async (req, res) => {
  try {
    const { q, status, from, to, year, month, codigo_orgao_superior, codigo_orgao } = req.query as {
      q?: string;
      status?: string;
      from?: string;
      to?: string;
      year?: string;
      month?: string;
      codigo_orgao_superior?: string;
      codigo_orgao?: string;
    };
    console.log("Transactions request - filters:", {
      q,
      status,
      from,
      to,
      year,
      month,
      codigo_orgao_superior,
      codigo_orgao,
    });

    // Try database first
    try {
      let query = `
        SELECT
          ROW_NUMBER() OVER (ORDER BY COALESCE(data_transacao, '1970-01-01'::timestamp) DESC) as id,
          cpf_portador,
          data_transacao,
          nome_favorecido as favorecido,
          cnpj_ou_cpf_favorecido as cnpjFavorecido,
          valor_transacao as valor,
          transacao as tipo,
          'aprovado' as status
        FROM transparencia.cpgf
      `;

      const params: (string | Date | number)[] = [];
      const conditions: string[] = [];

      const yearNum = year ? parseInt(year) : undefined;
      const monthNum = month ? parseInt(month) : undefined;

      // Filtros de data: incluir registros com data null (dados sigilosos) quando não há filtro específico
      if (from) {
        conditions.push(`(data_transacao::date >= $${params.length + 1} OR data_transacao IS NULL)`);
        params.push(from);
      }

      if (to) {
        conditions.push(`(data_transacao::date <= $${params.length + 1} OR data_transacao IS NULL)`);
        params.push(to);
      }

      // Filtro por ano/mês usando campos de índice (ano_extrato / mes_extrato)
      // Incluir registros com ano/mês null (dados sigilosos) quando há filtro específico
      if (yearNum) {
        conditions.push(`(ano_extrato = $${params.length + 1} OR ano_extrato IS NULL)`);
        params.push(yearNum);
      }

      if (monthNum) {
        conditions.push(`(mes_extrato = $${params.length + 1} OR mes_extrato IS NULL)`);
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
      // Mas incluir registros com data null (dados sigilosos)
      if (!from && !to && !year && !month) {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        const defaultFrom = threeMonthsAgo.toISOString().split("T")[0];
        conditions.push(`(data_transacao::date >= $${params.length + 1} OR data_transacao IS NULL)`);
        params.push(defaultFrom);
      }

      // Nota: No banco de dados, todas as transações têm status 'aprovado' (hardcoded na linha 87)
      // Se o filtro de status for diferente de 'aprovado', não há transações para retornar
      if (status && typeof status === "string") {
        const statusLower = status.toLowerCase();
        if (statusLower !== "aprovado") {
          console.log("Status filter is not 'aprovado', returning empty array");
          return res.json([]);
        }
        // Se for 'aprovado', não precisa adicionar condição WHERE pois todas já são 'aprovado'
        console.log("Status filter is 'aprovado', returning all transactions");
      }

      if (q && typeof q === "string") {
        const ql = q.toLowerCase();
        conditions.push(`(
          (cpf_portador IS NOT NULL AND LOWER(cpf_portador) LIKE $${params.length + 1}) OR
          LOWER(nome_favorecido) LIKE $${params.length + 1} OR
          LOWER(CAST(valor_transacao AS TEXT)) LIKE $${params.length + 1}
        )`);
        params.push(`%${ql}%`);
      }

      if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(" AND ")}`;
      }

      // Ordenar por data (mais recente primeiro), mas colocar registros com data null no final
      query += ` ORDER BY COALESCE(data_transacao, '1970-01-01'::timestamp) DESC`;

      console.log("Executing query:", query);
      console.log("Query params:", params);

      const result = await pool.query(query, params);
      console.log(`Database query returned ${result.rows.length} transactions`);

      const dbTransactions = result.rows.map((row) => {
        // Tratar dados sigilosos (cpf_portador e data_transacao null)
        const isSigiloso = !row.cpf_portador || !row.data_transacao;
        
        let cpfPortador: string;
        if (isSigiloso || !row.cpf_portador) {
          cpfPortador = "Dados Sigilosos";
        } else {
          const cpf = row.cpf_portador;
          cpfPortador =
            cpf.length >= 6
              ? `CPF ${cpf.substring(0, 3)}***${cpf.substring(cpf.length - 3)}`
              : `CPF ${cpf}`;
        }
        
        let dataTransacao: string;
        if (isSigiloso || !row.data_transacao) {
          dataTransacao = new Date().toISOString(); // Usar data atual como fallback para ordenação
        } else {
          dataTransacao = row.data_transacao.toISOString();
        }
        
        return {
          id: row.id,
          cpfPortador: cpfPortador,
          dataTransacao: dataTransacao,
          favorecido: row.favorecido || "",
          cnpjFavorecido: row.cnpjfavorecido || "",
          valor: parseFloat(row.valor) || 0,
          tipo: row.tipo || "",
          status: row.status || "aprovado",
        };
      });

      return res.json(dbTransactions);
    } catch (dbError) {
      console.error("Database error, using mock data:", dbError);
      if (dbError instanceof Error) {
        console.error("Error message:", dbError.message);
        console.error("Error stack:", dbError.stack);
      }
    }

    // Fallback to mock data
    const parseDate = (s?: string) => (s ? new Date(s) : undefined);
    const fromDate = parseDate(from as string);
    const toDate = parseDate(to as string);

    let filtered = transactions.filter((t) => {
      const d = new Date(t.dataTransacao);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });

    if (status && typeof status === "string") {
      const statusLower = status.toLowerCase();
      console.log(`Filtering mock data by status: ${statusLower}`);
      filtered = filtered.filter((t) => t.status.toLowerCase() === statusLower);
      console.log(`After status filter: ${filtered.length} transactions`);
    }

    if (q && typeof q === "string") {
      const ql = q.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.cpfPortador.toLowerCase().includes(ql) ||
          t.favorecido.toLowerCase().includes(ql) ||
          t.valor.toString().includes(ql)
      );
    }

    res.json(filtered);
  } catch (error) {
    console.error("Error fetching transactions:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get single transaction
router.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  const t = transactions.find((x) => x.id === id);
  if (!t) return res.status(404).json({ error: "Not found" });
  res.json(t);
});

// Create transaction
router.post("/", (req, res) => {
  const body = req.body as Partial<Transaction>;
  const nextId = transactions.length
    ? Math.max(...transactions.map((t) => t.id)) + 1
    : 1;
  const newTx: Transaction = {
    id: nextId,
    cpfPortador: body.cpfPortador || "CPF ***000",
    dataTransacao: body.dataTransacao || new Date().toISOString(),
    favorecido: body.favorecido || "Desconhecido",
    cnpjFavorecido: body.cnpjFavorecido || "CNPJ 00.000.000/****-00",
    valor: body.valor || 0,
    tipo: body.tipo || "Compra",
    status: body.status || "pendente",
  };
  transactions.unshift(newTx);
  res.status(201).json(newTx);
});

// Delete (for testing)
router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  const before = transactions.length;
  transactions = transactions.filter((t) => t.id !== id);
  res.json({ deleted: before - transactions.length });
});

export default router;
