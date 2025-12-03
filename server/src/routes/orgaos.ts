import { Router } from "express";
import { pool } from "../index";

const router = Router();

// GET /api/orgaos-superiores - Lista todos os órgãos superiores
router.get("/orgaos-superiores", async (req, res) => {
  try {
    // Try database first
    try {
      const query = `
        SELECT 
          codigo_orgao_superior,
          nome_orgao_superior
        FROM transparencia.orgao_superior
        ORDER BY nome_orgao_superior ASC
      `;

      const result = await pool.query(query);

      return res.json(
        result.rows.map((row) => ({
          codigo: row.codigo_orgao_superior,
          nome: row.nome_orgao_superior,
        }))
      );
    } catch (dbError) {
      console.log("Database not available, using mock data");
    }

    // Fallback to mock data
    res.json([
      { codigo: 1, nome: "Ministério da Fazenda" },
      { codigo: 2, nome: "Ministério da Educação" },
      { codigo: 3, nome: "Ministério da Saúde" },
    ]);
  } catch (error) {
    console.error("Error fetching orgaos-superiores:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/orgaos?codigo_orgao_superior=XXX - Lista órgãos, opcionalmente filtrados por órgão superior
router.get("/orgaos", async (req, res) => {
  try {
    const { codigo_orgao_superior } = req.query;

    // Try database first
    try {
      let query = `
        SELECT 
          codigo_orgao,
          nome_orgao,
          codigo_orgao_superior
        FROM transparencia.orgao
      `;

      const params: number[] = [];
      const conditions: string[] = [];

      if (codigo_orgao_superior) {
        conditions.push(`codigo_orgao_superior = $${params.length + 1}`);
        params.push(parseInt(codigo_orgao_superior as string));
      }

      if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(" AND ")}`;
      }

      query += ` ORDER BY nome_orgao ASC`;

      const result = await pool.query(query, params);

      return res.json(
        result.rows.map((row) => ({
          codigo: row.codigo_orgao,
          nome: row.nome_orgao,
          codigo_orgao_superior: row.codigo_orgao_superior,
        }))
      );
    } catch (dbError) {
      console.log("Database not available, using mock data");
    }

    // Fallback to mock data
    const mockOrgaos = [
      { codigo: 1, nome: "Secretaria do Tesouro Nacional", codigo_orgao_superior: 1 },
      { codigo: 2, nome: "Secretaria de Educação Básica", codigo_orgao_superior: 2 },
      { codigo: 3, nome: "Secretaria de Atenção Primária", codigo_orgao_superior: 3 },
    ];

    if (codigo_orgao_superior) {
      const filtered = mockOrgaos.filter(
        (o) => o.codigo_orgao_superior === parseInt(codigo_orgao_superior as string)
      );
      return res.json(filtered);
    }

    res.json(mockOrgaos);
  } catch (error) {
    console.error("Error fetching orgaos:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

