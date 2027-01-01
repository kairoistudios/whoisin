import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "../../app/db/schema";
import type { AppDb } from "../../app/db/types";
import { createAuth } from "../../app/lib/auth.server";
import { createMemoryMailer } from "../../app/lib/mailer/memory";
import { requestMagicLink } from "../../app/lib/magic-link.server";
import { ROOT } from "./sqlite";

export function readLocalAuthSecret(): string {
  const fromEnv = process.env.BETTER_AUTH_SECRET?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  try {
    const raw = readFileSync(join(ROOT, ".dev.vars"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }
      const eq = trimmed.indexOf("=");
      if (eq === -1) {
        continue;
      }
      if (trimmed.slice(0, eq) === "BETTER_AUTH_SECRET") {
        const value = trimmed.slice(eq + 1).trim();
        if (value) {
          return value;
        }
      }
    }
  } catch {
    // Fall through to the shared local placeholder used by preview tests.
  }
  return "local-dev-secret-local-dev-secret-32ch";
}

export function localD1SqlitePath(): string {
  const dir = join(ROOT, ".wrangler/state/v3/d1/miniflare-D1DatabaseObject");
  const files = readdirSync(dir).filter(
    (name) => name.endsWith(".sqlite") && name !== "metadata.sqlite",
  );
  if (files.length === 0) {
    throw new Error("Local D1 sqlite file was not found");
  }
  if (files.length === 1) {
    return join(dir, files[0]!);
  }

  // `wrangler d1 --local` and `--env demo` persist separate sqlite files.
  // Probe the top-level local DB so sign-in writes to the same file preview uses.
  const probeId = "01TESTL0CALD1PATHPR0BE001";
  const probe = spawnSync(
    "npx",
    [
      "wrangler",
      "d1",
      "execute",
      "DB",
      "--local",
      "--yes",
      "--command",
      `INSERT OR REPLACE INTO magic_link_rate_limits (id, window_started_at, count) VALUES ('${probeId}', '2027-01-01T00:00:00.000Z', 0);`,
    ],
    { stdio: "pipe" },
  );
  if (probe.status !== 0) {
    throw new Error("Failed to probe the local D1 sqlite path");
  }
  try {
    for (const name of files) {
      const sqlite = new Database(join(dir, name), { readonly: true });
      try {
        const row = sqlite
          .prepare("SELECT id FROM magic_link_rate_limits WHERE id = ?")
          .get(probeId) as { id: string } | undefined;
        if (row) {
          return join(dir, name);
        }
      } finally {
        sqlite.close();
      }
    }
  } finally {
    spawnSync(
      "npx",
      [
        "wrangler",
        "d1",
        "execute",
        "DB",
        "--local",
        "--yes",
        "--command",
        `DELETE FROM magic_link_rate_limits WHERE id = '${probeId}';`,
      ],
      { stdio: "pipe" },
    );
  }
  throw new Error("Local D1 sqlite file was not found");
}

export function applyLocalSql(sql: string): void {
  const result = spawnSync(
    "npx",
    ["wrangler", "d1", "execute", "DB", "--local", "--yes", "--command", sql],
    { stdio: "inherit" },
  );
  if (result.status !== 0) {
    throw new Error("Failed to apply local D1 fixture SQL");
  }
}

export async function createMagicLinkUrl(
  email: string,
  baseURL: string,
): Promise<string> {
  const sqlite = new Database(localD1SqlitePath());
  sqlite.pragma("foreign_keys = ON");
  try {
    const db = drizzle(sqlite, { schema }) as unknown as AppDb;
    const mailer = createMemoryMailer();
    const auth = createAuth({
      db,
      env: {
        ENVIRONMENT: "local",
        BETTER_AUTH_SECRET: readLocalAuthSecret(),
        BETTER_AUTH_URL: baseURL,
      },
      mailer,
    });
    await requestMagicLink({
      auth,
      db,
      env: { ENVIRONMENT: "local", EMAIL_ENFORCE_ALLOWLIST: "false" },
      request: new Request(`${baseURL}/sign-in`, {
        headers: { origin: baseURL },
      }),
      email,
      callbackURL: "/",
      ip: `203.0.113.${Math.floor(Math.random() * 200) + 1}`,
    });
    const text = mailer.messages[0]?.text ?? "";
    const urlMatch = text.match(/https?:\/\/\S+/);
    if (!urlMatch?.[0]) {
      throw new Error(`No magic link recorded for ${email}`);
    }
    return urlMatch[0];
  } finally {
    sqlite.close();
  }
}

export async function signInCookie(email: string, baseURL: string): Promise<string> {
  const magicLink = await createMagicLinkUrl(email, baseURL);
  const token = new URL(magicLink).searchParams.get("token");
  if (!token) {
    throw new Error(`Magic link for ${email} did not include a token`);
  }
  const verify = await fetch(
    `${baseURL}/api/auth/magic-link/verify?token=${encodeURIComponent(token)}&callbackURL=%2F`,
    { redirect: "manual" },
  );
  const setCookies =
    typeof verify.headers.getSetCookie === "function"
      ? verify.headers.getSetCookie()
      : [verify.headers.get("set-cookie") ?? ""];
  const session = setCookies
    .map((cookie) => cookie.split(";")[0] ?? "")
    .find((cookie) => cookie.startsWith("better-auth.session_token="));
  if (!session) {
    throw new Error(
      `Sign-in for ${email} did not return a session cookie (status ${verify.status})`,
    );
  }
  return session;
}
