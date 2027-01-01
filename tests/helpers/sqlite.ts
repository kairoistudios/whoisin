import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";

const ROOT = join(import.meta.dirname, "../..");

export function openMemoryDb(): Database.Database {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  return db;
}

export function applyMigrations(db: Database.Database): string[] {
  const dir = join(ROOT, "drizzle");
  const files = readdirSync(dir)
    .filter((name) => name.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = readFileSync(join(dir, file), "utf8").replaceAll(
      "--> statement-breakpoint",
      "",
    );
    db.exec(sql);
  }

  return files;
}

export function applySeed(db: Database.Database): void {
  const sql = readFileSync(join(ROOT, "scripts/seed.sql"), "utf8");
  db.exec(sql);
}

export { ROOT };
