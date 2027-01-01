import { normalizeEmail } from "../normalize";
import { createCloudflareMailer, type CloudflareEmailBinding } from "./cloudflare";
import { createMemoryMailer, sharedMemoryMailer, type MemoryMailer } from "./memory";
import { createResendMailer } from "./resend";
import { MailerError, type Mailer, type MailMessage } from "./types";

export type MailerEnv = {
  ENVIRONMENT: string;
  MAILER_IMPLEMENTATION?: string;
  EMAIL_ENFORCE_ALLOWLIST?: string;
  EMAIL_ALLOWED_RECIPIENTS?: string;
  MAIL_FROM?: string;
  RESEND_API_KEY?: string;
  EMAIL?: CloudflareEmailBinding;
};

export type CreateMailerOptions = {
  fetchImpl?: typeof fetch;
  memoryMailer?: MemoryMailer;
};

export function parseAllowlist(raw: string | undefined): string[] {
  if (!raw) {
    return [];
  }
  return raw
    .split(",")
    .map((entry) => normalizeEmail(entry))
    .filter((entry) => entry.length > 0);
}

export function isAllowlistEnforced(env: MailerEnv): boolean {
  if (env.EMAIL_ENFORCE_ALLOWLIST === "true") {
    return true;
  }
  if (env.EMAIL_ENFORCE_ALLOWLIST === "false") {
    return false;
  }
  return env.ENVIRONMENT === "dev" || env.ENVIRONMENT === "demo";
}

export function assertRecipientAllowed(env: MailerEnv, email: string): void {
  if (!isAllowlistEnforced(env)) {
    return;
  }
  const allowed = parseAllowlist(env.EMAIL_ALLOWED_RECIPIENTS);
  const normalized = normalizeEmail(email);
  if (allowed.length === 0) {
    throw new MailerError(
      "This environment only sends magic links to verified destination addresses, and EMAIL_ALLOWED_RECIPIENTS is empty. Ask the platform team to add and verify the address.",
      "RECIPIENT_ALLOWLIST_EMPTY",
      403,
    );
  }
  if (!allowed.includes(normalized)) {
    throw new MailerError(
      "This environment can only email verified destination addresses. That recipient is not on EMAIL_ALLOWED_RECIPIENTS, so the magic link was not sent.",
      "RECIPIENT_NOT_ALLOWED",
      403,
    );
  }
}

export function createFallbackMailer(primary: Mailer, fallback: Mailer | null): Mailer {
  return {
    async send(message: MailMessage) {
      try {
        await primary.send(message);
      } catch (error) {
        if (!fallback) {
          throw error;
        }
        await fallback.send(message);
      }
    },
  };
}

export function createMailer(env: MailerEnv, options: CreateMailerOptions = {}): Mailer {
  const implementation = (env.MAILER_IMPLEMENTATION ?? "").trim() || defaultImplementation(env);
  const from = env.MAIL_FROM?.trim() || "noreply@example.test";

  let inner: Mailer;
  if (implementation === "memory") {
    inner = options.memoryMailer ?? sharedMemoryMailer;
  } else {
    const primary = createCloudflareMailer(env.EMAIL, from);
    const fallback = env.RESEND_API_KEY
      ? createResendMailer(env.RESEND_API_KEY, from, options.fetchImpl ?? fetch)
      : null;
    inner = createFallbackMailer(primary, fallback);
  }

  return {
    async send(message) {
      assertRecipientAllowed(env, message.to);
      await inner.send({
        ...message,
        to: normalizeEmail(message.to),
      });
    },
  };
}

function defaultImplementation(env: MailerEnv): string {
  if (env.ENVIRONMENT === "local") {
    return "memory";
  }
  return "cloudflare";
}

export { createMemoryMailer, MailerError };
export type { Mailer, MailMessage, MemoryMailer };
