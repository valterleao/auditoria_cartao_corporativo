# Corporate Card Guardian — Backend (dev)

This folder contains a minimal Express API used as an intermediate backend for the frontend.

## Database Setup

1. Install PostgreSQL locally
2. Create the database and run the SQL script:
   ```sql
   psql -U postgres -f database.sql
   ```
3. Create a `.env` file with your database connection:
   ```
   DATABASE_URL=postgresql://postgres:password@localhost:5432/AUDITSIS
   PORT=4040
   NODE_ENV=development
   ```

## Database Tables

- **`transparencia.cpgf`**: Main transactions table with CGPF data
- **`transparencia.auditoria_cartao`**: Audit table for alerts and monitoring

Run (PowerShell):

```powershell
cd server
npm install
npm run dev
```

Default server: `http://localhost:4040`.

Useful endpoints:

- `GET /api/health` — health check
- `GET /api/transactions` — list transactions (query `?q=` or `?status=`)
- `GET /api/transactions/:id` — get transaction by id
- `POST /api/transactions` — create transaction (JSON body)
- `POST /api/auth/login` — dev login (any username/password)
- `GET /api/metrics?from=YYYY-MM-DD&to=YYYY-MM-DD` — get aggregated metrics for the period
  - Response: `{ totalTransactions, totalValue, ticketAverage, portadores }`
- `GET /api/alerts?from=YYYY-MM-DD&to=YYYY-MM-DD` — list alerts (filtered by period)

Example (PowerShell):

```powershell
Invoke-RestMethod -Uri http://localhost:4040/api/transactions -Method Get

Invoke-RestMethod -Uri http://localhost:4040/api/auth/login -Method Post -Body (@{ username='test'; password='x' } | ConvertTo-Json) -ContentType 'application/json'
```

Integration notes:

- The frontend can call `http://localhost:4040/api/...` directly in dev. Ensure CORS is allowed (the server enables CORS by default).
- For production, replace the in-memory store with a persistent DB and secure authentication.
