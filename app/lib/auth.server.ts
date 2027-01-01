import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins";
import { accounts, sessions, users, verifications } from "~/db/schema";
import type { AppDb } from "~/db/types";
import { createId } from "./ids";
import type { Mailer } from "./mailer";
import { normalizeEmail } from "./normalize";
import { hashedSessionAdapter } from "./session-token.server";

export type AuthEnv = {
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  ENVIRONMENT: string;
};

export function createAuth(options: {
  db: AppDb;
  env: AuthEnv;
  mailer: Mailer;
}) {
  const secret = options.env.BETTER_AUTH_SECRET?.trim();
  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET is not set.");
  }
  const baseURL = options.env.BETTER_AUTH_URL?.trim();
  if (!baseURL) {
    throw new Error("BETTER_AUTH_URL is not set.");
  }

  return betterAuth({
    secret,
    baseURL,
    database: hashedSessionAdapter(
      drizzleAdapter(options.db, {
        provider: "sqlite",
        schema: {
          users,
          sessions,
          accounts,
          verifications,
        },
      }),
    ),
    emailAndPassword: {
      enabled: false,
    },
    user: {
      modelName: "users",
      additionalFields: {
        phone: { type: "string", required: false, input: true },
        platformRole: {
          type: "string",
          required: false,
          defaultValue: "none",
          input: false,
        },
        disabledAt: { type: "string", required: false, input: false },
        deletedAt: { type: "string", required: false, input: false },
      },
    },
    session: {
      modelName: "sessions",
    },
    account: {
      modelName: "accounts",
    },
    verification: {
      modelName: "verifications",
    },
    advanced: {
      database: {
        generateId: () => createId(),
      },
      useSecureCookies: options.env.ENVIRONMENT !== "local",
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const email = normalizeEmail(user.email);
            const fallbackName = email.split("@")[0] || "member";
            return {
              data: {
                ...user,
                email,
                name: user.name?.trim() || fallbackName,
              },
            };
          },
        },
      },
    },
    plugins: [
      magicLink({
        expiresIn: 15 * 60,
        storeToken: "hashed",
        sendMagicLink: async ({ email, url }) => {
          await options.mailer.send({
            to: email,
            subject: "Your Who Is In sign-in link",
            text: `Sign in to Who Is In with this link (expires in 15 minutes):\n\n${url}\n`,
            html: `<p>Sign in to Who Is In with this link (expires in 15 minutes):</p><p><a href="${url}">${url}</a></p>`,
          });
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
