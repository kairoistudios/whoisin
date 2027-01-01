import { z } from "zod";

export const healthResponseSchema = z.object({
  ok: z.boolean(),
  environment: z.string().min(1),
  d1: z.object({
    ok: z.boolean(),
  }),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

type HealthEnv = {
  ENVIRONMENT: string;
  DB: {
    prepare(query: string): {
      first<T = Record<string, unknown>>(): Promise<T | null>;
    };
  };
};

export async function getHealth(env: HealthEnv): Promise<HealthResponse> {
  let d1Ok = false;
  try {
    const row = await env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    d1Ok = row?.ok === 1;
  } catch {
    d1Ok = false;
  }

  return healthResponseSchema.parse({
    ok: d1Ok,
    environment: env.ENVIRONMENT,
    d1: { ok: d1Ok },
  });
}
