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

  it("applies migrations 0000, 0001, and 0002 in order", () => {
    const migrated = openMemoryDb();
    const files = applyMigrations(migrated);
    expect(files).toEqual([
      "0000_init_schema.sql",
      "0001_immutability_triggers.sql",
      "0002_glorious_mephistopheles.sql",
      "0003_auth_enrollment.sql",
    ]);

    const index = migrated
      .prepare(
        "SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?",
      )
      .get("commitments_offer_household_unique") as { sql: string };
    expect(index.sql).toMatch(/WHERE/i);
    expect(index.sql).toMatch(/'open'/);
    expect(index.sql).toMatch(/'locked'/);
    migrated.close();
  });

  it("rejects a duplicate open or locked commitment for the same household and offer", () => {
    applySeed(db);

    insertContractCheck(db, {
      id: "01SYNCHECKAAAA000000000099",
      householdId: "01SYNH0VSEH01D000000000001",
    });
    expect(() =>
      insertHardCommitment(db, {
        id: "01SYNDVP1CATEC0MM1T0000001",
        householdId: "01SYNH0VSEH01D000000000001",
        membershipId: "01SYNMEMB0WNERA00000000001",
        checkId: "01SYNCHECKAAAA000000000099",
      }),
    ).toThrow(/UNIQUE/i);

    insertContractCheck(db, {
      id: "01SYNCHECKBBBB000000000099",
      householdId: "01SYNH0VSEH01D000000000002",
    });
    expect(() =>
      insertOpenCommitment(db, {
        id: "01SYNDVP1CATES0FT000000001",
        householdId: "01SYNH0VSEH01D000000000002",
        membershipId: "01SYNMEMB0WNERB00000000002",
        checkId: "01SYNCHECKBBBB000000000099",
      }),
    ).toThrow(/UNIQUE/i);
  });

  it("allows a new open commitment after the previous one is canceled", () => {
    applySeed(db);

    db.prepare("UPDATE commitments SET status = ?, updated_at = ? WHERE id = ?").run(
      "canceled",
      "2027-01-02T00:00:00.000Z",
      "01SYNC0MM1THARD00000000001",
    );
    insertContractCheck(db, {
      id: "01SYNCHECKAAAA000000000099",
      householdId: "01SYNH0VSEH01D000000000001",
    });
    insertOpenCommitment(db, {
      id: "01SYNREC0MM1T0000000000001",
      householdId: "01SYNH0VSEH01D000000000001",
      membershipId: "01SYNMEMB0WNERA00000000001",
      checkId: "01SYNCHECKAAAA000000000099",
    });

    const rows = db
      .prepare(
        `SELECT id, status, existing_contract_check_id FROM commitments
         WHERE offer_id = ? AND household_id = ?
         ORDER BY created_at, id`,
      )
      .all("01SYN0FFERLAWN000000000001", "01SYNH0VSEH01D000000000001") as Array<{
      id: string;
      status: string;
      existing_contract_check_id: string;
    }>;
    expect(rows).toEqual([
      {
        id: "01SYNC0MM1THARD00000000001",
        status: "canceled",
        existing_contract_check_id: "01SYNCHECKAAAA000000000001",
      },
      {
        id: "01SYNREC0MM1T0000000000001",
        status: "open",
        existing_contract_check_id: "01SYNCHECKAAAA000000000099",
      },
    ]);
  });

  it("allows a new open commitment after the previous one is withdrawn", () => {
    applySeed(db);

    db.prepare("UPDATE commitments SET status = ?, updated_at = ? WHERE id = ?").run(
      "withdrawn",
      "2027-01-02T00:00:00.000Z",
      "01SYNC0MM1TS0FT00000000002",
    );
    insertContractCheck(db, {
      id: "01SYNCHECKBBBB000000000099",
      householdId: "01SYNH0VSEH01D000000000002",
    });
    insertOpenCommitment(db, {
      id: "01SYNREC0MM1TS0FT000000002",
      householdId: "01SYNH0VSEH01D000000000002",
      membershipId: "01SYNMEMB0WNERB00000000002",
      checkId: "01SYNCHECKBBBB000000000099",
    });

    const rows = db
      .prepare(
        `SELECT id, status, existing_contract_check_id FROM commitments
         WHERE offer_id = ? AND household_id = ?
         ORDER BY created_at, id`,
      )
      .all("01SYN0FFERLAWN000000000001", "01SYNH0VSEH01D000000000002") as Array<{
      id: string;
      status: string;
      existing_contract_check_id: string;
    }>;
    expect(rows).toEqual([
      {
        id: "01SYNC0MM1TS0FT00000000002",
        status: "withdrawn",
        existing_contract_check_id: "01SYNCHECKBBBB000000000002",
      },
      {
        id: "01SYNREC0MM1TS0FT000000002",
        status: "open",
        existing_contract_check_id: "01SYNCHECKBBBB000000000099",
      },
    ]);
  });

  it("allows two terminal commitments plus one active for the same household and offer", () => {
    applySeed(db);

    db.prepare("UPDATE commitments SET status = ?, updated_at = ? WHERE id = ?").run(
      "canceled",
      "2027-01-02T00:00:00.000Z",
      "01SYNC0MM1THARD00000000001",
    );

    insertContractCheck(db, {
      id: "01SYNCHECKAAAA000000000098",
      householdId: "01SYNH0VSEH01D000000000001",
    });
    db.prepare(
      `INSERT INTO commitments (
        id, community_id, offer_id, household_id, created_by_membership_id,
        kind, target_tier_id, status, existing_contract_check_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      "01SYNWITHDRWNC0MM1T0000001",
      "01SYNC0MMVNTY0000000000001",
      "01SYN0FFERLAWN000000000001",
      "01SYNH0VSEH01D000000000001",
      "01SYNMEMB0WNERA00000000001",
      "soft",
      "01SYNT1ERNEXT0000000000002",
      "withdrawn",
      "01SYNCHECKAAAA000000000098",
      "2027-01-02T00:00:00.000Z",
      "2027-01-02T00:00:00.000Z",
    );

    insertContractCheck(db, {
      id: "01SYNCHECKAAAA000000000099",
      householdId: "01SYNH0VSEH01D000000000001",
    });
    insertOpenCommitment(db, {
      id: "01SYNREC0MM1T0000000000001",
      householdId: "01SYNH0VSEH01D000000000001",
      membershipId: "01SYNMEMB0WNERA00000000001",
      checkId: "01SYNCHECKAAAA000000000099",
    });

    const rows = db
      .prepare(
        `SELECT status FROM commitments
         WHERE offer_id = ? AND household_id = ?
         ORDER BY status`,
      )
      .all("01SYN0FFERLAWN000000000001", "01SYNH0VSEH01D000000000001") as Array<{
      status: string;
    }>;
    expect(rows.map((row) => row.status)).toEqual([
      "canceled",
      "open",
      "withdrawn",
    ]);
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

function insertContractCheck(
  db: Database.Database,
  row: { id: string; householdId: string },
): void {
  db.prepare(
    `INSERT INTO existing_contract_checks (
      id, community_id, offer_id, household_id, method, answers,
      has_existing_contract, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    row.id,
    "01SYNC0MMVNTY0000000000001",
    "01SYN0FFERLAWN000000000001",
    row.householdId,
    "questionnaire",
    '{"has_existing_contract":false}',
    0,
    "2027-01-02T00:00:00.000Z",
  );
}

function insertHardCommitment(
  db: Database.Database,
  row: {
    id: string;
    householdId: string;
    membershipId: string;
    checkId: string;
  },
): void {
  db.prepare(
    `INSERT INTO commitments (
      id, community_id, offer_id, household_id, created_by_membership_id,
      kind, status, existing_contract_check_id, locked_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    row.id,
    "01SYNC0MMVNTY0000000000001",
    "01SYN0FFERLAWN000000000001",
    row.householdId,
    row.membershipId,
    "hard",
    "locked",
    row.checkId,
    "2027-01-02T00:00:00.000Z",
    "2027-01-02T00:00:00.000Z",
    "2027-01-02T00:00:00.000Z",
  );
}

function insertOpenCommitment(
  db: Database.Database,
  row: {
    id: string;
    householdId: string;
    membershipId: string;
    checkId: string;
  },
): void {
  db.prepare(
    `INSERT INTO commitments (
      id, community_id, offer_id, household_id, created_by_membership_id,
      kind, target_tier_id, status, existing_contract_check_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    row.id,
    "01SYNC0MMVNTY0000000000001",
    "01SYN0FFERLAWN000000000001",
    row.householdId,
    row.membershipId,
    "soft",
    "01SYNT1ERNEXT0000000000002",
    "open",
    row.checkId,
    "2027-01-02T00:00:00.000Z",
    "2027-01-02T00:00:00.000Z",
  );
}
