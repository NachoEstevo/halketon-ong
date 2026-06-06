import "server-only";

import { neon } from "@neondatabase/serverless";

import { getDatabaseEnv } from "@/lib/config/env";

export interface DatabaseClient {
  query<T extends Record<string, unknown>>(
    queryText: string,
    params?: unknown[]
  ): Promise<T[]>;
}

export function createDatabaseClient(): DatabaseClient {
  const sql = neon(getDatabaseEnv().DATABASE_URL);

  return {
    async query<T extends Record<string, unknown>>(queryText: string, params = []) {
      return (await sql.query(queryText, params)) as T[];
    }
  };
}
