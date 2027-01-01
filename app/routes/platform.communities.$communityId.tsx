import { Form, useActionData, useLoaderData } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/platform.communities.$communityId";
import { getRequestServices } from "~/lib/context.server";
import { rotateInviteToken } from "~/lib/communities.server";
import { changeCommunityAdmin, importResidentRecords } from "~/lib/enrollment.server";
import { requireActor } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseForm } from "~/lib/http.server";
import { communities, users } from "~/db/schema";
import { eq } from "drizzle-orm";

const adminSchema = z.object({
  intent: z.literal("admin"),
  email: z.string().trim().email(),
  reason: z.string().trim().max(200).optional(),
});

const importSchema = z.object({
  intent: z.literal("import"),
  sourceNote: z.string().trim().min(1).max(200),
  csv: z.string().trim().min(1),
});

const rotateSchema = z.object({
  intent: z.literal("rotate"),
});

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Manage community · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  if (actor.platformRole !== "platform_team") {
    throw new Response("Forbidden", { status: 403 });
  }
  const community = await services.db
    .select()
    .from(communities)
    .where(eq(communities.id, params.communityId))
    .get();
  if (!community) {
    throw new Response("Not found", { status: 404 });
  }
  const url = new URL(request.url);
  return {
    community: { id: community.id, name: community.name, slug: community.slug },
    inviteToken: url.searchParams.get("invite"),
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  if (actor.platformRole !== "platform_team") {
    throw new Response("Forbidden", { status: 403 });
  }
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "");
  try {
    if (intent === "admin") {
      const form = parseForm(adminSchema, formData);
      const user = await services.db
        .select()
        .from(users)
        .where(eq(users.email, form.email.toLowerCase()))
        .get();
      if (!user) {
        throw new Error("That user must sign in once before they can be made admin.");
      }
      await changeCommunityAdmin(services.db, actor, {
        communityId: params.communityId,
        newAdminUserId: user.id,
        reason: form.reason,
      });
      return { ok: true as const, message: "Administrator updated." };
    }
    if (intent === "import") {
      const form = parseForm(importSchema, formData);
      const rows = parseResidentCsv(form.csv);
      await importResidentRecords(services.db, actor, {
        communityId: params.communityId,
        sourceNote: form.sourceNote,
        rows,
      });
      return { ok: true as const, message: `Imported ${rows.length} resident records.` };
    }
    if (intent === "rotate") {
      parseForm(rotateSchema, formData);
      const token = await rotateInviteToken(services.db, actor, params.communityId);
      return { ok: true as const, message: `New invite token: ${token}` };
    }
    throw new Error("Unknown action.");
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

function parseResidentCsv(csv: string) {
  const lines = csv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const rows = [];
  for (const [index, line] of lines.entries()) {
    if (index === 0 && /name/i.test(line) && /address/i.test(line)) {
      continue;
    }
    const [name, address, email] = line.split(",").map((part) => part.trim());
    if (!name || !address) {
      throw new Error("Each CSV row needs name and address.");
    }
    rows.push({ name, address, email: email || undefined });
  }
  if (rows.length === 0) {
    throw new Error("CSV contained no resident rows.");
  }
  return rows;
}

export default function ManageCommunity() {
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>{loaderData.community.name}</h1>
      {loaderData.inviteToken ? (
        <p>
          Invite link:{" "}
          <code>
            /join/{loaderData.community.slug}?token={loaderData.inviteToken}
          </code>
        </p>
      ) : null}
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}

      <h2>Assign administrator</h2>
      <Form method="post">
        <input type="hidden" name="intent" value="admin" />
        <label>
          User email
          <input type="email" name="email" required />
        </label>
        <label>
          Reason
          <input type="text" name="reason" />
        </label>
        <button type="submit">Change administrator</button>
      </Form>

      <h2>Resident records</h2>
      <p>
        R2 is deferred, so this step stores normalized rows in D1 only. Original
        CSV files are not uploaded.
      </p>
      <Form method="post">
        <input type="hidden" name="intent" value="import" />
        <label>
          Source note
          <input type="text" name="sourceNote" required />
        </label>
        <label>
          CSV (name,address,email)
          <textarea name="csv" rows={6} required />
        </label>
        <button type="submit">Import records</button>
      </Form>

      <h2>Invite link</h2>
      <Form method="post">
        <input type="hidden" name="intent" value="rotate" />
        <button type="submit">Rotate invite token</button>
      </Form>
    </main>
  );
}
