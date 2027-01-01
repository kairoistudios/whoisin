import { describe, expect, it } from "vitest";
import { getHealth } from "../app/lib/health";

function fakeDb(ok: boolean) {
  return {
    prepare() {
      return {
        first: async <T,>() => (ok ? ({ ok: 1 } as T) : null),
      };
    },
  };
}

describe("health", () => {
  it("reports the environment name and a successful D1 check", async () => {
    const body = await getHealth({
      ENVIRONMENT: "dev",
      DB: fakeDb(true),
    });

    expect(body).toEqual({
      ok: true,
      environment: "dev",
      d1: { ok: true },
    });
  });

  it("reports a failed D1 check", async () => {
    const body = await getHealth({
      ENVIRONMENT: "demo",
      DB: fakeDb(false),
    });

    expect(body.ok).toBe(false);
    expect(body.environment).toBe("demo");
    expect(body.d1.ok).toBe(false);
  });
});
