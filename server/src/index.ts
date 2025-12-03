import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import morgan from "morgan";
import { Pool } from "pg";

import transactionsRouter from "./routes/transactions";
import authRouter from "./routes/auth";
import metricsRouter from "./routes/metrics";
import alertsRouter from "./routes/alerts";
import orgaosRouter from "./routes/orgaos";

const app = express();

// Database connection
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://postgres:password@localhost:5432/AUDITSIS",
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : false,
});

// Test database connection and verify auth functions
pool.query("SELECT NOW()", async (err, res) => {
  if (err) {
    console.error("Database connection error:", err);
  } else {
    console.log("Database connected successfully");

    // Verificar se as funções de autenticação existem
    try {
      const funcCheck = await pool.query(`
        SELECT 
          EXISTS(
            SELECT 1 FROM pg_proc p
            JOIN pg_namespace n ON p.pronamespace = n.oid
            WHERE n.nspname = 'transparencia' 
            AND p.proname = 'verify_password'
          ) as verify_exists,
          EXISTS(
            SELECT 1 FROM pg_proc p
            JOIN pg_namespace n ON p.pronamespace = n.oid
            WHERE n.nspname = 'transparencia' 
            AND p.proname = 'encrypt_password'
          ) as encrypt_exists
      `);

      const { verify_exists, encrypt_exists } = funcCheck.rows[0];

      if (!verify_exists || !encrypt_exists) {
        console.warn("⚠️  ATENÇÃO: Funções de autenticação não encontradas!");
        console.warn(
          "   Execute o script: server/create_function_encrypt_password.sql"
        );
        console.warn("   E também: server/create_usuario.sql");
      } else {
        console.log("✓ Funções de autenticação verificadas");
      }
    } catch (checkError) {
      console.warn(
        "⚠️  Não foi possível verificar funções de autenticação:",
        checkError
      );
    }
  }
});

// Export pool for use in routes
export { pool };

app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/transactions", transactionsRouter);
app.use("/api/metrics", metricsRouter);
app.use("/api/alerts", alertsRouter);
app.use("/api", orgaosRouter);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

const port = process.env.PORT ? Number(process.env.PORT) : 4000;
app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
