import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import { schemaTables } from "../app/db/schema";
import { applyMigrations, applySeed, openMemoryDb } from "./helpers/sqlite";

describe("schema migrations", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = openMemoryDb();
    applyMigrations(db);
  });

  afterEach(() => {
    db.close();
  });

  it("creates every §1 entity table plus the VendorUser join", () => {
    const rows = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
      .all() as Array<{ name: string }>;
    const names = rows.map((row) => row.name);
    for (const table of schemaTables) {
      expect(names).toContain(table);
    }
  });

  it("rejects a second commitment for the same household and offer", () => {
    applySeed(db);

    expect(() =>
      db
        .prepare(
          `INSERT INTO commitments (
            id, community_id, offer_id, household_id, created_by_membership_id,
            kind, status, existing_contract_check_id, locked_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          "01SYNDVP1CATEC0MM1T0000001",
          "01SYNC0MMVNTY0000000000001",
          "01SYN0FFERLAWN000000000001",
          "01SYNH0VSEH01D000000000001",
          "01SYNMEMB0WNERA00000000001",
          "hard",
          "locked",
          "01SYNCHECKAAAA000000000001",
          "2027-01-02T00:00:00.000Z",
          "2027-01-02T00:00:00.000Z",
          "2027-01-02T00:00:00.000Z",
        ),
    ).toThrow(/UNIQUE/i);
  });

  it("rejects a duplicate membership in the same community", () => {
    applySeed(db);

    expect(() =>
      db
        .prepare(
          `INSERT INTO memberships (
            id, community_id, user_id, role, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(
          "01SYNDVP1CATEMEMB000000001",
          "01SYNC0MMVNTY0000000000001",
          "01SYNADM1N0000000000000001",
          "admin",
          "approved",
          "2027-01-02T00:00:00.000Z",
        ),
    ).toThrow(/UNIQUE/i);
  });

  it("keeps signature records and audit logs immutable", () => {
    applySeed(db);

    expect(() =>
      db
        .prepare("UPDATE signature_records SET ip = ? WHERE id = ?")
        .run("203.0.113.99", "01SYNS1GNATVRE000000000001"),
    ).toThrow(/immutable/i);

    expect(() =>
      db
        .prepare("DELETE FROM audit_logs WHERE id = ?")
        .run("01SYNAVD1TLOG0000000000001"),
    ).toThrow(/append-only/i);
  });

  it("stores service-period pricing against a tier snapshot", () => {
    applySeed(db);
    const row = db
      .prepare(
        `SELECT period_start, period_end, amount_cents, currency, tier_snapshot_id
         FROM payment_records WHERE id = ?`,
      )
      .get("01SYNPAYMENT0000000000001") as {
      period_start: string;
      period_end: string;
      amount_cents: number;
      currency: string;
      tier_snapshot_id: string;
    };

    expect(row.period_start).toBe("2027-01-01");
    expect(row.amount_cents).toBe(4500);
    expect(row.currency).toBe("USD");
    expect(row.tier_snapshot_id).toBe("01SYNSNAPSH0T0000000000001");
  });
});

describe("seed", () => {
  it("applies synthetic seed data cleanly and can be re-run", () => {
    const db = openMemoryDb();
    applyMigrations(db);
    applySeed(db);
    applySeed(db);

    const users = db.prepare("SELECT email FROM users ORDER BY email").all() as Array<{
      email: string;
    }>;
    expect(users.map((row) => row.email)).toEqual([
      "alex.admin@example.com",
      "avery.homeowner@example.com",
      "blake.homeowner@example.com",
      "casey.vendor@example.com",
      "pat.platform@example.test",
    ]);

    const locked = db
      .prepare(
        "SELECT COUNT(*) AS count FROM commitments WHERE offer_id = ? AND status = 'locked'",
      )
      .get("01SYN0FFERLAWN000000000001") as { count: number };
    expect(locked.count).toBe(1);

    db.close();
  });
});
