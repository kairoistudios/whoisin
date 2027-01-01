import { createDb } from "~/db/client.server";
import type { AppDb } from "~/db/types";
import { createAuth, type Auth } from "./auth.server";
import { createMailer, type Mailer } from "./mailer";

export type RequestServices = {
  env: Env;
  db: AppDb;
  mailer: Mailer;
  auth: Auth;
};

export function getRequestServices(context: {
  cloudflare: { env: Env };
}): RequestServices {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const mailer = createMailer(env);
  const auth = createAuth({ db, env, mailer });
  return { env, db, mailer, auth };
}
