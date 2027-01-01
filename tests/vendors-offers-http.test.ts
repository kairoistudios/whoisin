import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import { applyLocalSql, localD1SqlitePath, signInCookie } from "./helpers/local-auth";

const PORT = 4185;
const BASE = `http://127.0.0.1:${PORT}`;
const COMMUNITY_A = "01SYNC0MMVNTY0000000000001";
const COMMUNITY_B = "01TESTC0MMVNTYB00000000002";
const VENDOR_A = "01SYNVEND0RBIZ000000000001";
const VENDOR_B = "01SYNVEND0RBIZ000000000002";
const OPEN_OFFER = "01SYN0FFERLAWN000000000001";
const DRAFT_OFFER = "01TESTDRAFT0FFERCURR000001";
const SENTINEL_TIER = "01TESTTIERCURRSENTINEL0001";

async function waitForServer(timeoutMs: number): Promise<void> {
  const started = Date.now();
  let lastError: unknown;
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${BASE}/api/health`);
      if (response.ok || response.status === 503) {
        return;
      }
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Timed out waiting for preview server");
}

function expectCommonHeaders(response: Response) {
  expect(response.headers.get("x-frame-options")).toBe("DENY");
  expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  expect(response.headers.get("referrer-policy")).toBe(
    "strict-origin-when-cross-origin",
  );
  const csp = response.headers.get("content-security-policy") ?? "";
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self' 'nonce-");
}

describe("vendor and offer HTTP authorization", () => {
  let server: ChildProcess | undefined;
  let homeownerCookie = "";
  let adminCookie = "";
  let vendorACookie = "";
  let platformCookie = "";

  beforeAll(async () => {
    const migrate = spawnSync(
      "npx",
      ["wrangler", "d1", "migrations", "apply", "DB", "--local"],
      { stdio: "inherit" },
    );
    if (migrate.status !== 0) {
      throw new Error("Failed to apply local D1 migrations before vendor/offer tests");
    }
    const seed = spawnSync("npm", ["run", "db:seed:local"], { stdio: "inherit" });
    if (seed.status !== 0) {
      throw new Error("Failed to seed local D1 before vendor/offer tests");
    }
    applyLocalSql(`
      INSERT OR IGNORE INTO communities (id, name, slug, status, invite_token_hash, created_by, created_at)
      VALUES ('${COMMUNITY_B}', 'Example Pines', 'example-pines-offers', 'active', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z');
      INSERT OR IGNORE INTO users (id, email, name, platform_role, created_at, email_verified, updated_at)
      VALUES ('01TESTADMINB0000000000002', 'blair.admin@example.com', 'Blair Admin', 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z');
      INSERT OR IGNORE INTO memberships (id, community_id, user_id, role, status, financial_implications_agreed_at, financial_implications_version, created_at)
      VALUES ('01TESTMEMBADMINB000000002', '${COMMUNITY_B}', '01TESTADMINB0000000000002', 'admin', 'approved', '2027-01-01T00:00:00.000Z', 'v1', '2027-01-01T00:00:00.000Z');
    `);

    const build = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
    if (build.status !== 0) {
      throw new Error("Failed to build the app before vendor/offer tests");
    }
    server = spawn(
      "npx",
      ["vite", "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
      { stdio: "pipe", detached: true },
    );
    await waitForServer(30_000);
    homeownerCookie = await signInCookie("avery.homeowner@example.com", BASE);
    adminCookie = await signInCookie("alex.admin@example.com", BASE);
    vendorACookie = await signInCookie("casey.vendor@example.com", BASE);
    platformCookie = await signInCookie("pat.platform@example.test", BASE);
  }, 180_000);

  afterAll(() => {
    if (server?.pid) {
      try {
        process.kill(-server.pid, "SIGTERM");
      } catch {
        server.kill("SIGTERM");
      }
    }
  });

  it("lets a homeowner read an open offer and sets security headers", async () => {
    const list = await fetch(`${BASE}/communities/${COMMUNITY_A}/offers`, {
      headers: { cookie: homeownerCookie },
    });
    const listBody = await list.text();
    expect(list.status).toBe(200);
    expect(listBody).toContain("Example Oaks lawn visits");
    expectCommonHeaders(list);

    const detail = await fetch(
      `${BASE}/communities/${COMMUNITY_A}/offers/${OPEN_OFFER}`,
      { headers: { cookie: homeownerCookie } },
    );
    const detailBody = await detail.text();
    expect(detail.status).toBe(200);
    expect(detailBody).toContain("Tier schedule");
    expectCommonHeaders(detail);
  });

  it("returns 403 when a homeowner opens or posts offer admin pages", async () => {
    const getResponse = await fetch(
      `${BASE}/communities/${COMMUNITY_A}/admin/offers/new`,
      { headers: { cookie: homeownerCookie } },
    );
    expect(getResponse.status).toBe(403);
    expectCommonHeaders(getResponse);

    const postResponse = await fetch(
      `${BASE}/communities/${COMMUNITY_A}/admin/offers/new`,
      {
        method: "POST",
        headers: {
          cookie: homeownerCookie,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: "title=Nope&description=Nope&categoryId=01SYNCATEG0RY0000000000001&vendorId=01SYNVEND0RBIZ000000000001&commitmentModes=both&contractTemplateId=01SYNTEMP1ATE0000000000001&feeConfigJson=%7B%22scenarios%22%3A%5B%7B%22scenario%22%3A%22pilot_offplatform%22%2C%22payer%22%3A%22homeowner%22%2C%22type%22%3A%22flat%22%2C%22amount%22%3A0%7D%5D%7D",
        redirect: "manual",
      },
    );
    expect(postResponse.status).toBe(403);
    expectCommonHeaders(postResponse);
  });

  it("returns 404 when vendor A reads vendor B", async () => {
    const response = await fetch(`${BASE}/vendors/${VENDOR_B}`, {
      headers: { cookie: vendorACookie },
    });
    const body = await response.text();
    expect(response.status).toBe(404);
    expect(body).not.toContain("Other Hedge Co");
    expectCommonHeaders(response);

    const own = await fetch(`${BASE}/vendors/${VENDOR_A}`, {
      headers: { cookie: vendorACookie },
    });
    expect(own.status).toBe(200);
  });

  it("returns 404 when community A admin touches community B offers", async () => {
    const getResponse = await fetch(
      `${BASE}/communities/${COMMUNITY_B}/admin/offers/new`,
      { headers: { cookie: adminCookie } },
    );
    expect(getResponse.status).toBe(404);

    const postResponse = await fetch(
      `${BASE}/communities/${COMMUNITY_B}/admin/offers/new`,
      {
        method: "POST",
        headers: {
          cookie: adminCookie,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: "title=Nope&description=Nope&categoryId=01SYNCATEG0RY0000000000001&vendorId=01SYNVEND0RBIZ000000000001&commitmentModes=both&contractTemplateId=01SYNTEMP1ATE0000000000001&feeConfigJson=%7B%22scenarios%22%3A%5B%7D%5D%7D",
        redirect: "manual",
      },
    );
    expect(postResponse.status).toBe(404);
  });

  it("returns 400 when Zod rejects a bad vendor application", async () => {
    const response = await fetch(`${BASE}/vendors/apply`, {
      method: "POST",
      headers: {
        cookie: homeownerCookie,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: "businessName=&services=lawn&serviceArea=Example&contactEmail=not-an-email",
      redirect: "manual",
    });
    expect(response.status).toBe(400);
    expectCommonHeaders(response);
  });

  it("lets the platform team open vendor review with security headers", async () => {
    const response = await fetch(`${BASE}/platform/vendors`, {
      headers: { cookie: platformCookie },
    });
    const body = await response.text();
    expect(response.status).toBe(200);
    expect(body).toContain("Vendor review");
    expectCommonHeaders(response);
  });

  it("returns 400 and writes nothing when a tier save omits currency", async () => {
    applyLocalSql(`
      INSERT OR REPLACE INTO offers (id, community_id, category_id, vendor_id, title, description, commitment_modes, status, fee_config, contract_template_id, posted_by_membership_id, opens_at, closes_at, created_at)
      VALUES ('${DRAFT_OFFER}', '${COMMUNITY_A}', '01SYNCATEG0RY0000000000001', '01SYNVEND0RBIZ000000000001', 'Currency required draft', 'Draft used to check missing currency.', 'both', 'draft', '{"scenarios":[{"scenario":"pilot_offplatform","payer":"homeowner","type":"flat","amount":0}]}', '01SYNTEMP1ATE0000000000001', '01SYNMEMBADM1N000000000001', NULL, NULL, '2027-01-01T00:00:00.000Z');
      DELETE FROM tiers WHERE offer_id = '${DRAFT_OFFER}';
      INSERT INTO tiers (id, offer_id, position, min_households, max_households, price_cents, currency, price_unit, service_level, duration, service_model)
      VALUES ('${SENTINEL_TIER}', '${DRAFT_OFFER}', 0, 0, NULL, 4500, 'USD', 'per_visit', 'Sentinel tier', 'season', 'crew');
    `);

    const body = new URLSearchParams({
      intent: "tiers",
      tierCount: "2",
      position_0: "0",
      minHouseholds_0: "0",
      maxHouseholds_0: "1",
      priceCents_0: "4500",
      priceUnit_0: "per_visit",
      serviceLevel_0: "Standard mow",
      position_1: "1",
      minHouseholds_1: "2",
      maxHouseholds_1: "",
      priceCents_1: "3500",
      priceUnit_1: "per_visit",
      serviceLevel_1: "Standard mow plus edge",
    });

    const response = await fetch(
      `${BASE}/communities/${COMMUNITY_A}/admin/offers/${DRAFT_OFFER}`,
      {
        method: "POST",
        headers: {
          cookie: platformCookie,
          "content-type": "application/x-www-form-urlencoded",
        },
        body,
        redirect: "manual",
      },
    );
    const text = await response.text();
    expect(response.status).toBe(400);
    expect(text).toContain("currency must be a 3-letter ISO 4217 code.");
    expectCommonHeaders(response);

    const sqlite = new Database(localD1SqlitePath());
    try {
      const rows = sqlite
        .prepare(
          "SELECT id, currency, service_level FROM tiers WHERE offer_id = ? ORDER BY position",
        )
        .all(DRAFT_OFFER) as Array<{
        id: string;
        currency: string;
        service_level: string;
      }>;
      expect(rows).toEqual([
        {
          id: SENTINEL_TIER,
          currency: "USD",
          service_level: "Sentinel tier",
        },
      ]);
    } finally {
      sqlite.close();
    }
  });
});
