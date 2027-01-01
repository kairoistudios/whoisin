interface D1Database {
  prepare(query: string): unknown;
}

interface SendEmail {
  send(message: {
    to: string;
    from: string;
    subject: string;
    text: string;
    html?: string;
  }): Promise<unknown>;
}

interface Env {
  DB: D1Database;
  EMAIL: SendEmail;
  ENVIRONMENT: string;
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  RESEND_API_KEY: string;
  MAILER_IMPLEMENTATION: string;
  EMAIL_ENFORCE_ALLOWLIST: string;
  EMAIL_ALLOWED_RECIPIENTS: string;
  MAIL_FROM: string;
}
