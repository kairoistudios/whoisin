import type { Route } from "./+types/api.health";
import { getHealth } from "~/lib/health";

export async function loader({ context }: Route.LoaderArgs) {
  const body = await getHealth(context.cloudflare.env);
  return Response.json(body, { status: body.ok ? 200 : 503 });
}
