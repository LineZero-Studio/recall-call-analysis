import { Pool, type QueryResultRow } from "pg";
import { getRecallConfig } from "@/lib/recall/config";
import { runPostgresMigrations } from "@/lib/storage/migrations";

let pool: Pool | null = null;

export function getPostgresPool(): Pool {
  if (pool) {
    return pool;
  }
  const config = getRecallConfig();
  if (!config.postgresUrl) {
    throw new Error("Missing POSTGRES_URL.");
  }
  pool = new Pool({ connectionString: config.postgresUrl });
  return pool;
}

export async function initializePostgres(): Promise<void> {
  await runPostgresMigrations(getPostgresPool());
}

export async function queryOne<T extends QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<T | null> {
  const result = await getPostgresPool().query<T>(text, values);
  return result.rows[0] ?? null;
}

export async function queryMany<T extends QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  const result = await getPostgresPool().query<T>(text, values);
  return result.rows;
}

export async function closePostgresPool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
