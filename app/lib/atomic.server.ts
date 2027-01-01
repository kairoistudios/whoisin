import type { AppDb } from "~/db/types";

export type SqlStatement = {
  sql: string;
  params: unknown[];
};

export type SqlRunResult = {
  changes: number;
};

type BetterSqliteClient = {
  prepare: (sql: string) => {
    run: (...params: unknown[]) => { changes: number };
    get: (...params: unknown[]) => unknown;
  };
  transaction: <T>(fn: () => T) => () => T;
};

type D1Bound = {
  first: <T = Record<string, unknown>>() => Promise<T | null>;
};

type D1Client = {
  prepare: (sql: string) => {
    bind: (...params: unknown[]) => D1Bound;
  };
  batch: (statements: unknown[]) => Promise<Array<{ meta?: { changes?: number } }>>;
};

function clientOf(db: AppDb): unknown {
  return (db as unknown as { $client?: unknown }).$client;
}

function isD1Client(client: unknown): client is D1Client {
  return Boolean(
    client &&
      typeof client === "object" &&
      "batch" in client &&
      typeof (client as D1Client).batch === "function",
  );
}

function isSqliteClient(client: unknown): client is BetterSqliteClient {
  return Boolean(
    client &&
      typeof client === "object" &&
      "transaction" in client &&
      typeof (client as BetterSqliteClient).transaction === "function" &&
      "prepare" in client,
  );
}

/**
 * Run statements as one D1 batch (a transaction) or one better-sqlite3
 * transaction in tests. D1 is single-threaded per database, so batches serialize.
 */
export async function runAtomicStatements(
  db: AppDb,
  statements: SqlStatement[],
): Promise<SqlRunResult[]> {
  if (statements.length === 0) {
    return [];
  }
  const client = clientOf(db);
  if (isD1Client(client)) {
    const results = await client.batch(
      statements.map((statement) =>
        client.prepare(statement.sql).bind(...statement.params),
      ),
    );
    return results.map((result) => ({ changes: result.meta?.changes ?? 0 }));
  }
  if (isSqliteClient(client)) {
    const run = client.transaction(() =>
      statements.map((statement) => {
        const result = client.prepare(statement.sql).run(...statement.params);
        return { changes: result.changes };
      }),
    );
    return run();
  }
  throw new Error("Database client cannot run atomic statements.");
}

/** Run one statement and return the first result row, if any. */
export async function queryFirst<T>(
  db: AppDb,
  sql: string,
  params: unknown[],
): Promise<T | null> {
  const client = clientOf(db);
  if (isD1Client(client)) {
    return (await client.prepare(sql).bind(...params).first<T>()) ?? null;
  }
  if (isSqliteClient(client)) {
    return (client.prepare(sql).get(...params) as T | undefined) ?? null;
  }
  throw new Error("Database client cannot run queries.");
}
