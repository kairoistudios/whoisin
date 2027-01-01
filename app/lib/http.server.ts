import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .email()
  .transform((value) => value.toLowerCase());

export function parseForm<T>(schema: z.ZodType<T>, form: FormData): T {
  const raw: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") {
      raw[key] = value;
    }
  }
  return schema.parse(raw);
}

export function parseFormOrBadRequest<T>(schema: z.ZodType<T>, form: FormData): T {
  try {
    return parseForm(schema, form);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Response(error.issues[0]?.message ?? "Invalid input", { status: 400 });
    }
    throw error;
  }
}

export function parseJsonField<T>(schema: z.ZodType<T>, raw: string, label: string): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Response(`${label} must be valid JSON.`, { status: 400 });
  }
  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new Response(result.error.issues[0]?.message ?? `Invalid ${label}.`, {
      status: 400,
    });
  }
  return result.data;
}

export function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "0.0.0.0"
  );
}

export function assertSameOrigin(request: Request): void {
  if (request.method === "GET" || request.method === "HEAD") {
    return;
  }
  const origin = request.headers.get("origin");
  if (!origin) {
    return;
  }
  const url = new URL(request.url);
  if (origin !== url.origin) {
    throw new Response("Invalid origin", { status: 403 });
  }
}

export function errorStatus(error: unknown): number {
  if (error instanceof Response) {
    return error.status;
  }
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as { status?: unknown }).status;
    if (typeof status === "number") {
      return status;
    }
  }
  if (error instanceof z.ZodError) {
    return 400;
  }
  return 500;
}

export function errorMessage(error: unknown): string {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? "Invalid input";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected error";
}
