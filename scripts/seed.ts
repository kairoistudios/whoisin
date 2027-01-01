import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

type Target = "local" | "remote";

function parseArgs(argv: string[]): { target: Target; env?: "dev" | "demo" } {
  const target: Target = argv.includes("--remote") ? "remote" : "local";
  const envFlagIndex = argv.indexOf("--env");
  const envValue = envFlagIndex >= 0 ? argv[envFlagIndex + 1] : undefined;
  if (envValue && envValue !== "dev" && envValue !== "demo") {
    throw new Error(`Unsupported environment "${envValue}". Use --env dev or --env demo.`);
  }
  return { target, env: envValue as "dev" | "demo" | undefined };
}

function refuseProd(envName: string | undefined) {
  const haystack = `${envName ?? ""} ${process.env.ENVIRONMENT ?? ""} ${process.env.WRANGLER_ENV ?? ""}`.toLowerCase();
  if (haystack.includes("prod")) {
    throw new Error("Seed refuses to run against prod bindings.");
  }
}

function main() {
  const { target, env } = parseArgs(process.argv.slice(2));
  refuseProd(env);

  const seedFile = resolve(process.cwd(), "scripts/seed.sql");
  const args = ["d1", "execute", "DB", `--file=${seedFile}`, target === "remote" ? "--remote" : "--local"];
  if (env) {
    args.push("--env", env);
  }
  args.push("--yes");

  const result = spawnSync("npx", ["wrangler", ...args], {
    stdio: "inherit",
    env: process.env,
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

main();
