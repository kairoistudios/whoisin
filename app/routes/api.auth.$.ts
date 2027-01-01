import type { Route } from "./+types/api.auth.$";
import { getRequestServices } from "~/lib/context.server";
import { clientIp, emailSchema, errorMessage, errorStatus } from "~/lib/http.server";
import { requestMagicLink } from "~/lib/magic-link.server";

const INVALID_JSON = { message: "Invalid request." };

function invalidJsonResponse(): Response {
  return Response.json(INVALID_JSON, { status: 400 });
}

function isJsonContentType(request: Request): boolean {
  const contentType = request.headers.get("content-type") ?? "";
  return contentType.toLowerCase().includes("application/json");
}

function isJsonParseError(error: unknown): boolean {
  return error instanceof SyntaxError;
}

async function rejectMalformedJson(request: Request): Promise<Response | null> {
  if (request.method === "GET" || request.method === "HEAD") {
    return null;
  }
  if (!isJsonContentType(request)) {
    return null;
  }
  try {
    await request.clone().json();
    return null;
  } catch {
    return invalidJsonResponse();
  }
}

async function readJsonObject(
  request: Request,
): Promise<Record<string, unknown> | Response> {
  let body: unknown;
  try {
    body = await request.clone().json();
  } catch {
    return invalidJsonResponse();
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return invalidJsonResponse();
  }
  return body as Record<string, unknown>;
}

async function handleAuthRequest(
  request: Request,
  handler: (request: Request) => Promise<Response> | Response,
): Promise<Response> {
  const malformed = await rejectMalformedJson(request);
  if (malformed) {
    return malformed;
  }
  try {
    return await handler(request);
  } catch (error) {
    if (isJsonParseError(error)) {
      return invalidJsonResponse();
    }
    throw error;
  }
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const { auth } = getRequestServices(context);
  return handleAuthRequest(request, (next) => auth.handler(next));
}

export async function action({ request, context }: Route.ActionArgs) {
  const services = getRequestServices(context);
  const url = new URL(request.url);

  if (url.pathname.endsWith("/sign-in/magic-link") && request.method === "POST") {
    const body = await readJsonObject(request);
    if (body instanceof Response) {
      return body;
    }
    try {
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
      if (isJsonParseError(error)) {
        return invalidJsonResponse();
      }
      return Response.json(
        { message: errorMessage(error) },
        { status: errorStatus(error) },
      );
    }
  }

  return handleAuthRequest(request, (next) => services.auth.handler(next));
}
