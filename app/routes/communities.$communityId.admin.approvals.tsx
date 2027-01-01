import { Form, useActionData } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/communities.$communityId.admin.approvals";
import { getRequestServices } from "~/lib/context.server";
import { decideMembership, listPendingMemberships } from "~/lib/enrollment.server";
import { requireActor, requireCommunityAccess } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseForm } from "~/lib/http.server";

const decisionSchema = z.object({
  membershipId: z.string().trim().min(1),
  decision: z.enum(["approved", "rejected"]),
});

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Approval queue · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(
    services.db,
    actor,
    params.communityId,
    "membership.approve",
  );
  const pending = await listPendingMemberships(
    services.db,
    actor,
    params.communityId,
  );
  return {
    communityId: params.communityId,
    pending: pending.map((row) => ({
      id: row.membership.id,
      name: row.user.name,
      email: row.user.email,
      address: row.household?.normalizedAddress ?? "",
    })),
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(
    services.db,
    actor,
    params.communityId,
    "membership.approve",
  );
  try {
    const form = parseForm(decisionSchema, await request.formData());
    await decideMembership(services.db, actor, {
      communityId: params.communityId,
      membershipId: form.membershipId,
      decision: form.decision,
    });
    return { ok: true as const, message: `Membership ${form.decision}.` };
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function Approvals({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Approval queue</h1>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      {loaderData.pending.length === 0 ? (
        <p>No pending homeowners.</p>
      ) : (
        <ul>
          {loaderData.pending.map((row) => (
            <li key={row.id}>
              {row.name} · {row.email} · {row.address}
              <Form method="post">
                <input type="hidden" name="membershipId" value={row.id} />
                <button type="submit" name="decision" value="approved">
                  Approve
                </button>
                <button type="submit" name="decision" value="rejected">
                  Reject
                </button>
              </Form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
