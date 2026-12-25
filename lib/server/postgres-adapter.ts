import type { Database } from "./db";

type PgPoolClient = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }>;
  release: () => void;
};

type PgPool = {
  connect: () => Promise<PgPoolClient>;
};

let cachedPool: PgPool | null = null;
let initializedTable = false;

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

async function getPool(): Promise<PgPool> {
  if (cachedPool) return cachedPool;
  // Runtime dynamic import keeps builds clean when optional `pg` driver is installed only in production
  const moduleName = "pg";
  const pgMod = (await import(/* webpackIgnore: true */ moduleName)) as {
    Pool: new (opts: { connectionString: string; ssl?: { rejectUnauthorized: boolean } | false }) => PgPool;
  };
  const conn = process.env.DATABASE_URL!.trim();
  const useSsl = conn.includes("sslmode=require") || process.env.PGSSL === "true";
  const rejectUnauthorized = process.env.PGSSL_REJECT_UNAUTHORIZED !== "false";
  cachedPool = new pgMod.Pool({
    connectionString: conn,
    ssl: useSsl ? { rejectUnauthorized } : false,
  });
  return cachedPool;
}

async function ensureStateTable(client: PgPoolClient) {
  if (initializedTable) return;
  await client.query(`
    CREATE TABLE IF NOT EXISTS gate_app_state (
      id TEXT PRIMARY KEY,
      state_json JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  initializedTable = true;
}

/**
 * Reads the atomic database snapshot from PostgreSQL `gate_app_state`,
 * seeding with `fallbackSeed()` on first boot.
 */
export async function postgresReadDb(fallbackSeed: () => Database): Promise<Database> {
  const pool = await getPool();
  const client = await pool.connect();
  try {
    await ensureStateTable(client);
    const res = await client.query(`SELECT state_json FROM gate_app_state WHERE id = $1`, ["primary"]);
    if (res.rows.length > 0 && res.rows[0]?.state_json) {
      return res.rows[0].state_json as Database;
    }
    const seed = fallbackSeed();
    await client.query(
      `INSERT INTO gate_app_state (id, state_json, updated_at) VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (id) DO NOTHING`,
      ["primary", JSON.stringify(seed)]
    );
    return seed;
  } finally {
    client.release();
  }
}

/**
 * Executes an atomic `SELECT ... FOR UPDATE` row lock transaction against PostgreSQL `gate_app_state`
 * so concurrent stall holds, ticket caps, and stock updates cannot race.
 */
export async function postgresChangeDb<T>(
  fallbackSeed: () => Database,
  fn: (db: Database) => T
): Promise<T> {
  const pool = await getPool();
  const client = await pool.connect();
  try {
    await ensureStateTable(client);
    await client.query("BEGIN");
    let res = await client.query(
      `SELECT state_json FROM gate_app_state WHERE id = $1 FOR UPDATE`,
      ["primary"]
    );
    let db: Database;
    if (res.rows.length > 0 && res.rows[0]?.state_json) {
      db = structuredClone(res.rows[0].state_json as Database);
    } else {
      db = fallbackSeed();
      await client.query(
        `INSERT INTO gate_app_state (id, state_json, updated_at) VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO NOTHING`,
        ["primary", JSON.stringify(db)]
      );
      res = await client.query(
        `SELECT state_json FROM gate_app_state WHERE id = $1 FOR UPDATE`,
        ["primary"]
      );
      if (res.rows.length > 0 && res.rows[0]?.state_json) {
        db = structuredClone(res.rows[0].state_json as Database);
      }
    }

    const result = fn(db);
    await client.query(
      `UPDATE gate_app_state SET state_json = $2::jsonb, updated_at = NOW() WHERE id = $1`,
      ["primary", JSON.stringify(db)]
    );
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => null);
    throw err;
  } finally {
    client.release();
  }
}
