import { z } from "zod";
import type { AppDb } from "~/db/types";
import type { Auth } from "./auth.server";
import { emailSchema } from "./http.server";
import { assertRecipientAllowed, type MailerEnv } from "./mailer";
import { consumeMagicLinkRateLimit } from "./rate-limit.server";

export const magicLinkRequestSchema = z.object({
  email: emailSchema,
  name: z.string().trim().max(120).optional(),
  callbackURL: z.string().trim().max(500).optional(),
});

export async function requestMagicLink(options: {
  auth: Auth;
  db: AppDb;
  env: MailerEnv;
  request: Request;
  email: string;
  name?: string;
  callbackURL?: string;
  ip: string;
}): Promise<{ ok: true; message: string }> {
  const parsed = magicLinkRequestSchema.parse({
    email: options.email,
    name: options.name,
    callbackURL: options.callbackURL,
  });

  await consumeMagicLinkRateLimit(options.db, {
    email: parsed.email,
    ip: options.ip,
  });
  assertRecipientAllowed(options.env, parsed.email);

  await options.auth.api.signInMagicLink({
    body: {
      email: parsed.email,
      name: parsed.name,
      callbackURL: parsed.callbackURL || "/",
      errorCallbackURL: "/sign-in?error=invalid_token",
    },
    headers: options.request.headers,
  });

  return {
    ok: true,
    message:
      "If that email can receive mail in this environment, a sign-in link is on its way.",
  };
}
