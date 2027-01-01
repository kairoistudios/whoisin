import { createRequestHandler } from "react-router";
import { createCspNonce, withSecurityHeaders } from "../app/lib/security-headers";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: {
      env: Env;
      ctx: ExecutionContext;
    };
    cspNonce: string;
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request, env, ctx) {
    const nonce = createCspNonce();
    const response = await requestHandler(request, {
      cloudflare: { env, ctx },
      cspNonce: nonce,
    });
    return withSecurityHeaders(response, request, env.ENVIRONMENT, nonce);
  },
} satisfies ExportedHandler<Env>;
