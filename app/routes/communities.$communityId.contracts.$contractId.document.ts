import type { Route } from "./+types/communities.$communityId.contracts.$contractId.document";
import { downloadContractDocument } from "~/lib/contracts.server";
import { getRequestServices } from "~/lib/context.server";
import { requireActor } from "~/lib/guards.server";
import { clientIp } from "~/lib/http.server";

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  const contract = await downloadContractDocument(
    services.db,
    actor,
    params.communityId,
    params.contractId,
    clientIp(request),
  );
  return new Response(contract.renderedBody, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${contract.id}.txt"`,
      "X-Contract-SHA256": contract.sha256,
    },
  });
}
