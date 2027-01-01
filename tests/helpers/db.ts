import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "../../app/db/schema";
import type { AppDb } from "../../app/db/types";
import { applyMigrations, applySeed, openMemoryDb } from "./sqlite";

export function openTestDb(seed = false): AppDb {
  const sqlite = openMemoryDb();
  applyMigrations(sqlite);
  if (seed) {
    applySeed(sqlite);
  }
  return drizzle(sqlite, { schema }) as unknown as AppDb;
}
