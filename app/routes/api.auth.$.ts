import type { Route } from "./+types/api.auth.$";
import { getRequestServices } from "~/lib/context.server";
import { clientIp, emailSchema, errorMessage, errorStatus } from "~/lib/http.server";
import { requestMagicLink } from "~/lib/magic-link.server";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { auth } = getRequestServices(context);
  return auth.handler(request);
}

export async function action({ request, context }: Route.ActionArgs) {
  const services = getRequestServices(context);
  const url = new URL(request.url);

  if (url.pathname.endsWith("/sign-in/magic-link") && request.method === "POST") {
    try {
      const body = (await request.clone().json()) as {
        email?: unknown;
        name?: unknown;
        callbackURL?: unknown;
      };
      const email = emailSchema.parse(body.email);
      await requestMagicLink({
        auth: services.auth,
        db: services.db,
        env: services.env,
        request,
        email,
        name: typeof body.name === "string" ? body.name : undefined,
        callbackURL:
          typeof body.callbackURL === "string" ? body.callbackURL : undefined,
        ip: clientIp(request),
      });
      return Response.json({ status: true });
    } catch (error) {
      return Response.json(
        { message: errorMessage(error) },
        { status: errorStatus(error) },
      );
    }
  }

  return services.auth.handler(request);
}
