import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  applySecurityHeaders,
  buildContentSecurityPolicy,
  withSecurityHeaders,
} from "../app/lib/security-headers";

const PORT = 4181;
const BASE = `http://127.0.0.1:${PORT}`;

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
  expect(csp).toContain("img-src 'self' data:");
  expect(csp).toContain("connect-src 'self'");
  expect(csp).toContain("form-action 'self'");
  expect(csp).toContain("base-uri 'none'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toContain("unsafe-url");
  return csp;
}

describe("security header helper", () => {
  it("sets HSTS outside local and Cache-Control on auth, API, and session responses", () => {
    const local = applySecurityHeaders(new Headers(), {
      nonce: "abc",
      environment: "local",
      pathname: "/",
      hasSessionCookie: false,
    });
    expect(local.get("strict-transport-security")).toBeNull();
    expect(local.get("cache-control")).toBeNull();

    const deployed = applySecurityHeaders(new Headers(), {
      nonce: "abc",
      environment: "dev",
      pathname: "/pending",
      hasSessionCookie: true,
      status: 200,
    });
    expect(deployed.get("strict-transport-security")).toBe(
      "max-age=31536000; includeSubDomains",
    );
    expect(deployed.get("cache-control")).toBe("no-store");
    expect(deployed.get("content-security-policy")).toBe(
      buildContentSecurityPolicy("abc"),
    );
  });

  it("preserves an existing Content-Type on JS and CSS responses", async () => {
    const js = withSecurityHeaders(
      new Response("console.log(1)", {
        headers: { "Content-Type": "text/javascript; charset=utf-8" },
      }),
      new Request("https://example.test/assets/entry.client.js"),
      "dev",
      "nonce",
    );
    expect(js.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(js.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await js.text()).toBe("console.log(1)");

    const css = withSecurityHeaders(
      new Response("body{color:#000}", {
        headers: { "Content-Type": "text/css; charset=utf-8" },
      }),
      new Request("https://example.test/assets/root.css"),
      "dev",
      "nonce",
    );
    expect(css.headers.get("content-type")).toBe("text/css; charset=utf-8");
    expect(css.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await css.text()).toBe("body{color:#000}");
  });
});

describe("Worker security headers", () => {
  let server: ChildProcess | undefined;

  beforeAll(async () => {
    const migrate = spawnSync(
      "npx",
      ["wrangler", "d1", "migrations", "apply", "DB", "--local"],
      { stdio: "inherit" },
    );
    if (migrate.status !== 0) {
      throw new Error("Failed to apply local D1 migrations before header tests");
    }

    const build = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
    if (build.status !== 0) {
      throw new Error("Failed to build the app before header tests");
    }

    server = spawn(
      "npx",
      ["vite", "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
      { stdio: "pipe", detached: true },
    );
    await waitForServer(30_000);
  }, 120_000);

  afterAll(() => {
    if (server?.pid) {
      try {
        process.kill(-server.pid, "SIGTERM");
      } catch {
        server.kill("SIGTERM");
      }
    }
  });

  it("sets headers on an SSR page and matches the CSP nonce to script tags", async () => {
    const response = await fetch(`${BASE}/sign-in`);
    const html = await response.text();
    expect(response.status).toBe(200);
    const csp = expectCommonHeaders(response);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("strict-transport-security")).toBeNull();

    const nonce = csp.match(/'nonce-([^']+)'/)?.[1];
    expect(nonce).toBeTruthy();
    const scriptNonces = [...html.matchAll(/<script\b[^>]*\bnonce="([^"]+)"/g)].map(
      (match) => match[1],
    );
    expect(scriptNonces.length).toBeGreaterThan(0);
    for (const scriptNonce of scriptNonces) {
      expect(scriptNonce).toBe(nonce);
    }
  });

  it("sets headers on /api/health", async () => {
    const response = await fetch(`${BASE}/api/health`);
    expect(response.status).toBe(200);
    expectCommonHeaders(response);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("sets headers on an auth endpoint", async () => {
    const response = await fetch(`${BASE}/api/auth/get-session`);
    expectCommonHeaders(response);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("sets headers on a redirect", async () => {
    const response = await fetch(`${BASE}/pending`, { redirect: "manual" });
    expect(response.status).toBeGreaterThanOrEqual(300);
    expect(response.status).toBeLessThan(400);
    expectCommonHeaders(response);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("sets nosniff on a hashed static JS asset and serves the favicon", async () => {
    const page = await fetch(`${BASE}/sign-in`);
    const html = await page.text();
    expect(page.status).toBe(200);
    expect(html).toContain('href="/favicon.ico"');

    const assetPath = html.match(/\/assets\/[^"' ]+\.js/)?.[0];
    expect(assetPath).toBeTruthy();
    const asset = await fetch(`${BASE}${assetPath}`);
    expect(asset.status).toBe(200);
    expect(asset.headers.get("content-type") ?? "").toMatch(/javascript/i);
    expect(asset.headers.get("x-content-type-options")).toBe("nosniff");
    expect(asset.headers.get("cache-control")).toBe(
      "public, max-age=31536000, immutable",
    );

    const favicon = await fetch(`${BASE}/favicon.ico`);
    expect(favicon.status).toBe(200);
    expect(favicon.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
