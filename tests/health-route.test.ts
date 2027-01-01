import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const PORT = 4179;
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForHealth(timeoutMs: number): Promise<Response> {
  const started = Date.now();
  let lastError: unknown;
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${BASE}/api/health`);
      return response;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Timed out waiting for /api/health");
}

describe("GET /api/health", () => {
  let server: ChildProcess | undefined;

  beforeAll(async () => {
    const migrate = spawnSync(
      "npx",
      ["wrangler", "d1", "migrations", "apply", "DB", "--local"],
      { stdio: "inherit" },
    );
    if (migrate.status !== 0) {
      throw new Error("Failed to apply local D1 migrations before health route test");
    }

    const build = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
    if (build.status !== 0) {
      throw new Error("Failed to build the app before health route test");
    }

    server = spawn(
      "npx",
      ["vite", "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
      { stdio: "pipe", detached: true },
    );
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

  it("responds with the environment name and a D1 connectivity check", async () => {
    const response = await waitForHealth(30_000);
    const raw = await response.text();
    expect(response.status, raw).toBe(200);
    const body = JSON.parse(raw) as {
      ok: boolean;
      environment: string;
      d1: { ok: boolean };
    };
    expect(body.ok).toBe(true);
    expect(body.environment).toBe("local");
    expect(body.d1.ok).toBe(true);
  });
});
