import type { Mailer, MailMessage } from "./types";

export type MemoryMailer = Mailer & {
  messages: MailMessage[];
  reset(): void;
};

export function createMemoryMailer(): MemoryMailer {
  const messages: MailMessage[] = [];
  return {
    messages,
    reset() {
      messages.length = 0;
    },
    async send(message) {
      messages.push({ ...message });
    },
  };
}

/** Process-wide recorder used by local/dev when MAILER_IMPLEMENTATION=memory. */
export const sharedMemoryMailer = createMemoryMailer();
