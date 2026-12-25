import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import pg from "pg";
import * as schema from "../../db/schema";

const { Pool } = pg;

let pool: pg.Pool | null = null;

export function getPgPool(): pg.Pool {
  if (!process.env.DATABASE_URL?.trim()) {
    throw new Error("DATABASE_URL is not configured.");
  }
  if (pool) return pool;
  const conn = process.env.DATABASE_URL.trim();
  const useSsl = conn.includes("sslmode=require") || process.env.PGSSL === "true";
  const rejectUnauthorized = process.env.PGSSL_REJECT_UNAUTHORIZED !== "false";
  pool = new Pool({
    connectionString: conn,
    ssl: useSsl ? { rejectUnauthorized } : false,
    max: 15,
  });
  return pool;
}

export function getDrizzleDb() {
  return drizzle(getPgPool(), { schema });
}

export type TenantDb = NodePgDatabase<typeof schema>;

/**
 * Executes a callback inside a PostgreSQL transaction with Row-Level Security (RLS)
 * tenant variables bound strictly to `SET LOCAL` so connection pool reuse can never leak state.
 */
export async function withTenantTx<T>(
  opts: { organizationId: string; userId: string },
  fn: (tx: TenantDb) => Promise<T>
): Promise<T> {
  const client = await getPgPool().connect();
  const db = drizzle(client, { schema });
  try {
    await client.query("BEGIN");
    await db.execute(sql`SELECT set_config('app.bypass_rls', 'off', true)`);
    await db.execute(sql`SELECT set_config('app.current_org_id', ${opts.organizationId}, true)`);
    await db.execute(sql`SELECT set_config('app.current_user_id', ${opts.userId}, true)`);
    const result = await fn(db);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => null);
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Executes an audited platform-admin or public-catalog read transaction (`bypass_rls = 'on'`).
 */
export async function withSystemTx<T>(
  userId: string | null,
  fn: (tx: TenantDb) => Promise<T>
): Promise<T> {
  const client = await getPgPool().connect();
  const db = drizzle(client, { schema });
  try {
    await client.query("BEGIN");
    await db.execute(sql`SELECT set_config('app.bypass_rls', 'on', true)`);
    await db.execute(sql`SELECT set_config('app.current_user_id', ${userId || "system"}, true)`);
    const result = await fn(db);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => null);
    throw err;
  } finally {
    client.release();
  }
}
