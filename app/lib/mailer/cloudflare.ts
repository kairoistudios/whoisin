import { MailerError, type Mailer, type MailMessage } from "./types";

export type CloudflareEmailBinding = {
  send(message: {
    to: string;
    from: string;
    subject: string;
    text: string;
    html?: string;
  }): Promise<unknown>;
};

export function createCloudflareMailer(
  binding: CloudflareEmailBinding | undefined,
  from: string,
): Mailer {
  return {
    async send(message: MailMessage) {
      if (!binding) {
        throw new MailerError(
          "Cloudflare Email Sending is not bound on this Worker.",
          "EMAIL_BINDING_MISSING",
          503,
        );
      }
      try {
        await binding.send({
          to: message.to,
          from,
          subject: message.subject,
          text: message.text,
          html: message.html,
        });
      } catch (error) {
        const code =
          error instanceof Error && "code" in error
            ? String((error as { code?: unknown }).code ?? "EMAIL_SEND_FAILED")
            : "EMAIL_SEND_FAILED";
        throw new MailerError(
          error instanceof Error ? error.message : "Cloudflare email send failed",
          code,
          502,
        );
      }
    },
  };
}
