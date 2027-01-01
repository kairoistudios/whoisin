import { MailerError, type Mailer, type MailMessage } from "./types";

export function createResendMailer(
  apiKey: string,
  from: string,
  fetchImpl: typeof fetch = fetch,
): Mailer {
  return {
    async send(message: MailMessage) {
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
      });

      if (!response.ok) {
        throw new MailerError(
          `Resend rejected the message (${response.status}).`,
          "RESEND_SEND_FAILED",
          502,
        );
      }
    },
  };
}
