import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");

type HeaderRule = {
  pattern: string;
  headers: Record<string, string>;
};

function parseHeadersFile(source: string): HeaderRule[] {
  const rules: HeaderRule[] = [];
  let current: HeaderRule | undefined;

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, "");
    if (!line.trim() || line.trim().startsWith("#")) {
      continue;
    }
    if (!/^\s/.test(rawLine)) {
      current = { pattern: line.trim(), headers: {} };
      rules.push(current);
      continue;
    }
    if (!current) {
      throw new Error(`Header line without a path rule: ${line}`);
    }
    const separator = line.indexOf(":");
    if (separator === -1) {
      throw new Error(`Invalid header line: ${line}`);
    }
    const name = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    current.headers[name] = value;
  }

  return rules;
}

function patternMatches(pattern: string, pathname: string): boolean {
  if (pattern === "/*") {
    return true;
  }
  if (pattern.endsWith("/*")) {
    const prefix = pattern.slice(0, -1);
    return pathname.startsWith(prefix);
  }
  return pattern === pathname;
}

function headersFor(rules: HeaderRule[], pathname: string): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const rule of rules) {
    if (!patternMatches(rule.pattern, pathname)) {
      continue;
    }
    for (const [name, value] of Object.entries(rule.headers)) {
      merged[name] = merged[name] ? `${merged[name]}, ${value}` : value;
    }
  }
  return merged;
}

describe("public/_headers", () => {
  const rules = parseHeadersFile(readFileSync(join(ROOT, "public/_headers"), "utf8"));

  it("sets nosniff on hashed /assets/* files and keeps the immutable cache", () => {
    const assets = rules.find((rule) => rule.pattern === "/assets/*");
    expect(assets).toBeDefined();
    expect(assets?.headers["cache-control"]).toBe(
      "public, max-age=31536000, immutable",
    );

    const js = headersFor(rules, "/assets/entry.client-BkrExZr6.js");
    expect(js["x-content-type-options"]).toBe("nosniff");
    expect(js["cache-control"]).toBe("public, max-age=31536000, immutable");
  });

  it("sets nosniff on the public favicon without changing Worker cache rules", () => {
    const favicon = headersFor(rules, "/favicon.ico");
    expect(favicon["x-content-type-options"]).toBe("nosniff");
    expect(favicon["cache-control"]).toBeUndefined();
  });
});
