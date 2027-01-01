import { Form, redirect, useActionData } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/enroll.$communityId";
import { getRequestServices } from "~/lib/context.server";
import { enrollHomeowner } from "~/lib/enrollment.server";
import {
  FINANCIAL_IMPLICATIONS_TEXT,
  FINANCIAL_IMPLICATIONS_VERSION,
} from "~/lib/financial";
import { getMembership, requireActor } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseForm } from "~/lib/http.server";
import { communities } from "~/db/schema";
import { eq } from "drizzle-orm";

const enrollSchema = z.object({
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().min(3).max(200),
  phone: z.string().trim().max(40).optional(),
  agreed: z.literal("yes"),
});

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Enrollment · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  const community = await services.db
    .select()
    .from(communities)
    .where(eq(communities.id, params.communityId))
    .get();
  if (!community || community.status !== "active") {
    throw new Response("Community not found", { status: 404 });
  }
  const membership = await getMembership(services.db, community.id, actor.userId);
  if (membership?.status === "approved") {
    throw redirect(`/communities/${community.id}`);
  }
  if (membership?.status === "pending") {
    throw redirect("/pending");
  }
  return {
    actor: { name: actor.name, email: actor.email },
    community: { id: community.id, name: community.name },
    agreementVersion: FINANCIAL_IMPLICATIONS_VERSION,
    agreementText: FINANCIAL_IMPLICATIONS_TEXT,
    rejected: membership?.status === "rejected",
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  try {
    const form = parseForm(enrollSchema, await request.formData());
    const membership = await enrollHomeowner(services.db, actor, {
      communityId: params.communityId,
      name: form.name,
      address: form.address,
      email: actor.email,
      phone: form.phone,
      agreed: form.agreed === "yes",
    });
    if (membership.status === "approved") {
      throw redirect(`/communities/${membership.communityId}`);
    }
    throw redirect("/pending");
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { message: errorMessage(error) };
  }
}

export default function Enroll({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Join {loaderData.community.name}</h1>
      {loaderData.rejected ? (
        <p className="error">A previous request for this community was rejected.</p>
      ) : null}
      {actionData?.message ? <p className="error">{actionData.message}</p> : null}
      <Form method="post">
        <label>
          Full name
          <input type="text" name="name" defaultValue={loaderData.actor.name} required />
        </label>
        <label>
          Address
          <input type="text" name="address" required />
        </label>
        <label>
          Phone (optional)
          <input type="tel" name="phone" />
        </label>
        <p>
          Signed-in email: <code>{loaderData.actor.email}</code>
        </p>
        <section>
          <h2>Financial implications ({loaderData.agreementVersion})</h2>
          <p>{loaderData.agreementText}</p>
          <label>
            <input type="checkbox" name="agreed" value="yes" required /> I agree to
            the financial implications of joining this community.
          </label>
        </section>
        <button type="submit">Submit enrollment</button>
      </Form>
    </main>
  );
}
