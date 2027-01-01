import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { applyLocalSql, signInCookie } from "./helpers/local-auth";

const PORT = 4183;
const BASE = `http://127.0.0.1:${PORT}`;
const COMMUNITY_A = "01SYNC0MMVNTY0000000000001";
const COMMUNITY_B = "01TESTC0MMVNTYB00000000002";
const PENDING_MEMBERSHIP = "01TESTPENDMEMB000000000099";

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
  expect(response.headers.get("permissions-policy")).toBe(
    "camera=(), microphone=(), geolocation=()",
  );
  const csp = response.headers.get("content-security-policy") ?? "";
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self' 'nonce-");
  expect(response.headers.get("cache-control")).toBe("no-store");
}

function expectNoInternals(body: string) {
  expect(body).not.toMatch(/at\s+\S+\s+\(/);
  expect(body).not.toMatch(/stack/i);
  expect(body).not.toContain("guards.server");
  expect(body).not.toContain("assertAuthorized");
}

describe("denied request HTTP status", () => {
  let server: ChildProcess | undefined;
  let blakeCookie = "";
  let adminCookie = "";
  let pendingCookie = "";

  beforeAll(async () => {
    const migrate = spawnSync(
      "npx",
      ["wrangler", "d1", "migrations", "apply", "DB", "--local"],
      { stdio: "inherit" },
    );
    if (migrate.status !== 0) {
      throw new Error("Failed to apply local D1 migrations before denied-status tests");
    }

    const seed = spawnSync("npm", ["run", "db:seed:local"], { stdio: "inherit" });
    if (seed.status !== 0) {
      throw new Error("Failed to seed local D1 before denied-status tests");
    }

    applyLocalSql(`
      INSERT OR IGNORE INTO communities (id, name, slug, status, invite_token_hash, created_by, created_at)
      VALUES ('${COMMUNITY_B}', 'Example Pines', 'example-pines-test', 'active', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z');
      INSERT OR IGNORE INTO users (id, email, name, platform_role, created_at, email_verified, updated_at)
      VALUES ('01TESTPEND1NG0000000000099', 'pending.qa@example.com', 'Pending QA', 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z');
      INSERT OR IGNORE INTO memberships (id, community_id, user_id, role, status, financial_implications_agreed_at, financial_implications_version, created_at)
      VALUES ('${PENDING_MEMBERSHIP}', '${COMMUNITY_A}', '01TESTPEND1NG0000000000099', 'homeowner', 'pending', '2027-01-01T00:00:00.000Z', 'v1', '2027-01-01T00:00:00.000Z');
    `);

    const build = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
    if (build.status !== 0) {
      throw new Error("Failed to build the app before denied-status tests");
    }

    server = spawn(
      "npx",
      ["vite", "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
      { stdio: "pipe", detached: true },
    );
    await waitForServer(30_000);

    blakeCookie = await signInCookie("blake.homeowner@example.com", BASE);
    adminCookie = await signInCookie("alex.admin@example.com", BASE);
    pendingCookie = await signInCookie("pending.qa@example.com", BASE);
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

  it("redirects unauthenticated admin approval requests to sign-in", async () => {
    const response = await fetch(
      `${BASE}/communities/${COMMUNITY_A}/admin/approvals`,
      { redirect: "manual" },
    );
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      `/sign-in?next=${encodeURIComponent(`/communities/${COMMUNITY_A}/admin/approvals`)}`,
    );
    expectCommonHeaders(response);
  });

  it("returns 403 when a homeowner opens or posts to admin approvals", async () => {
    const getResponse = await fetch(
      `${BASE}/communities/${COMMUNITY_A}/admin/approvals`,
      { headers: { cookie: blakeCookie } },
    );
    const getBody = await getResponse.text();
    expect(getResponse.status).toBe(403);
    expect(getBody).toContain("Forbidden");
    expect(getBody).not.toContain("Something went wrong");
    expectNoInternals(getBody);
    expectCommonHeaders(getResponse);

    const postResponse = await fetch(
      `${BASE}/communities/${COMMUNITY_A}/admin/approvals`,
      {
        method: "POST",
        headers: {
          cookie: blakeCookie,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: `membershipId=${PENDING_MEMBERSHIP}&decision=rejected`,
        redirect: "manual",
      },
    );
    const postBody = await postResponse.text();
    expect(postResponse.status).toBe(403);
    expect(postBody).toContain("Forbidden");
    expectNoInternals(postBody);
    expectCommonHeaders(postResponse);

    const statusResponse = spawnSync(
      "npx",
      [
        "wrangler",
        "d1",
        "execute",
        "DB",
        "--local",
        "--yes",
        "--json",
        "--command",
        `SELECT status FROM memberships WHERE id='${PENDING_MEMBERSHIP}'`,
      ],
      { encoding: "utf8" },
    );
    expect(statusResponse.status).toBe(0);
    expect(statusResponse.stdout).toContain('"status": "pending"');
  });

  it("returns 403 when a pending homeowner opens admin approvals", async () => {
    const response = await fetch(
      `${BASE}/communities/${COMMUNITY_A}/admin/approvals`,
      { headers: { cookie: pendingCookie } },
    );
    const body = await response.text();
    expect(response.status).toBe(403);
    expect(body).toContain("Forbidden");
    expectNoInternals(body);
    expectCommonHeaders(response);
  });

  it("returns 404 for admin approvals outside the user's community", async () => {
    const communityPage = await fetch(`${BASE}/communities/${COMMUNITY_B}`, {
      headers: { cookie: blakeCookie },
    });
    expect(communityPage.status).toBe(404);

    const response = await fetch(
      `${BASE}/communities/${COMMUNITY_B}/admin/approvals`,
      { headers: { cookie: blakeCookie } },
    );
    const body = await response.text();
    expect(response.status).toBe(404);
    expect(body).toContain("Not found");
    expect(body).not.toContain("Example Pines");
    expect(body).not.toContain("Something went wrong");
    expectNoInternals(body);
    expectCommonHeaders(response);
  });

  it("returns 403 when a non-platform user opens /platform", async () => {
    const response = await fetch(`${BASE}/platform`, {
      headers: { cookie: blakeCookie },
    });
    const body = await response.text();
    expect(response.status).toBe(403);
    expect(body).toContain("Forbidden");
    expect(body).not.toContain("Something went wrong");
    expectNoInternals(body);
    expectCommonHeaders(response);
  });

  it("still lets an admin open the approval queue", async () => {
    const response = await fetch(
      `${BASE}/communities/${COMMUNITY_A}/admin/approvals`,
      { headers: { cookie: adminCookie } },
    );
    const body = await response.text();
    expect(response.status).toBe(200);
    expect(body).toContain("Approval queue");
    expectCommonHeaders(response);
  });

  it("returns 400 for a malformed magic-link JSON body", async () => {
    const response = await fetch(`${BASE}/api/auth/sign-in/magic-link`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not-json",
    });
    const raw = await response.text();
    expect(response.status).toBe(400);
    expect(response.headers.get("content-type") ?? "").toContain("application/json");
    const body = JSON.parse(raw) as { message?: string };
    expect(body.message).toBe("Invalid request.");
    expect(raw).not.toMatch(/Unexpected|JSON at position|SyntaxError/i);
    expectCommonHeaders(response);
  });
});
