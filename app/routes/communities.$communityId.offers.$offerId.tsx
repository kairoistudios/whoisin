import { Form, Link, useActionData } from "react-router";
import type { Route } from "./+types/communities.$communityId.offers.$offerId";
import {
  cancelCommitment,
  createCommitment,
  createExistingContractCheck,
  getOfferCommitmentView,
  lockCommitment,
  withdrawCommitment,
} from "~/lib/commitments.server";
import {
  commitmentIdSchema,
  createCommitmentSchema,
  existingContractCheckSchema,
} from "~/lib/commitment-schemas";
import { getRequestServices } from "~/lib/context.server";
import { requireActor } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseFormOrBadRequest } from "~/lib/http.server";
import { getOfferForActor, listTiersForOffer } from "~/lib/offers.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Offer · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  const offer = await getOfferForActor(
    services.db,
    actor,
    params.communityId,
    params.offerId,
  );
  const schedule = await listTiersForOffer(services.db, offer.id);
  const view = await getOfferCommitmentView(
    services.db,
    actor,
    params.communityId,
    offer.id,
  );
  return {
    communityId: params.communityId,
    offer: {
      id: offer.id,
      title: offer.title,
      description: offer.description,
      status: offer.status,
      commitmentModes: offer.commitmentModes,
      opensAt: offer.opensAt,
      closesAt: offer.closesAt,
      feeConfig: offer.feeConfig,
    },
    tiers: schedule.map((tier) => ({
      id: tier.id,
      position: tier.position,
      minHouseholds: tier.minHouseholds,
      maxHouseholds: tier.maxHouseholds,
      priceCents: tier.priceCents,
      currency: tier.currency,
      priceUnit: tier.priceUnit,
      serviceLevel: tier.serviceLevel,
      duration: tier.duration,
      serviceModel: tier.serviceModel,
    })),
    view,
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await getOfferForActor(services.db, actor, params.communityId, params.offerId);
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "");
  try {
    if (intent === "check") {
      const form = parseFormOrBadRequest(existingContractCheckSchema, formData);
      let answers: Record<string, unknown> | undefined;
      if (form.answersJson) {
        try {
          const parsed: unknown = JSON.parse(form.answersJson);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new Response("Answers must be a JSON object.", { status: 400 });
          }
          answers = parsed as Record<string, unknown>;
        } catch (error) {
          if (error instanceof Response) {
            throw error;
          }
          throw new Response("Answers must be valid JSON.", { status: 400 });
        }
      }
      await createExistingContractCheck(services.db, actor, {
        communityId: params.communityId,
        offerId: params.offerId,
        method: form.method,
        hasExistingContract: form.hasExistingContract === "true",
        existingContractEndDate: form.existingContractEndDate || null,
        answers,
        uploadR2Key: form.uploadR2Key || null,
        uploadSha256: form.uploadSha256 || null,
      });
      return { ok: true as const, message: "Existing-contract check saved." };
    }
    if (intent === "commit") {
      const form = parseFormOrBadRequest(createCommitmentSchema, formData);
      await createCommitment(services.db, actor, {
        communityId: params.communityId,
        offerId: params.offerId,
        kind: form.kind,
        existingContractCheckId: form.existingContractCheckId,
        targetTierId: form.targetTierId || null,
        startDate: form.startDate || null,
      });
      return { ok: true as const, message: "Commitment saved." };
    }
    if (intent === "lock" || intent === "cancel" || intent === "withdraw") {
      const form = parseFormOrBadRequest(commitmentIdSchema, formData);
      if (intent === "lock") {
        await lockCommitment(services.db, actor, {
          communityId: params.communityId,
          commitmentId: form.commitmentId,
        });
        return { ok: true as const, message: "Commitment locked." };
      }
      if (intent === "cancel") {
        await cancelCommitment(services.db, actor, {
          communityId: params.communityId,
          commitmentId: form.commitmentId,
        });
        return { ok: true as const, message: "Commitment canceled." };
      }
      await withdrawCommitment(services.db, actor, {
        communityId: params.communityId,
        commitmentId: form.commitmentId,
      });
      return { ok: true as const, message: "Commitment withdrawn." };
    }
    throw new Response("Unknown action.", { status: 400 });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function OfferDetail({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  const { offer, view } = loaderData;
  const unusedCheck = view.unusedChecks[0];
  const overlapWarning =
    unusedCheck?.hasExistingContract && unusedCheck.existingContractEndDate
      ? `Existing contract ends ${unusedCheck.existingContractEndDate}. Check for overlap before committing.`
      : unusedCheck?.hasExistingContract
        ? "An existing contract was reported. Check for overlap before committing."
        : null;

  return (
    <main>
      <h1>{offer.title}</h1>
      <p>{offer.description}</p>
      <p>
        Status: {offer.status}. Commitment modes: {offer.commitmentModes}.
      </p>
      {offer.opensAt ? <p>Opens: {offer.opensAt}</p> : null}
      {offer.closesAt ? <p>Closes: {offer.closesAt}</p> : null}

      <h2>Current tier</h2>
      {loaderData.tiers.length === 0 ? (
        <p>Locked households: {view.state.lockedHouseholdCount}. No tier schedule yet.</p>
      ) : (
        <p>
          Locked households: {view.state.lockedHouseholdCount}. Tier{" "}
          {view.state.tier.position}: {view.state.tier.minHouseholds}
          {view.state.tier.maxHouseholds === null
            ? "+"
            : `–${view.state.tier.maxHouseholds}`}{" "}
          · {view.state.tier.priceCents} {view.state.tier.currency}{" "}
          {view.state.tier.priceUnit} · {view.state.tier.serviceLevel}
        </p>
      )}

      <h2>Tier schedule</h2>
      <ul>
        {loaderData.tiers.map((tier) => (
          <li key={tier.id}>
            Tier {tier.position}: {tier.minHouseholds}
            {tier.maxHouseholds === null ? "+" : `–${tier.maxHouseholds}`} households ·{" "}
            {tier.priceCents} {tier.currency} {tier.priceUnit} · {tier.serviceLevel}
            {tier.duration ? ` · ${tier.duration}` : ""}
            {tier.serviceModel ? ` · ${tier.serviceModel}` : ""}
          </li>
        ))}
      </ul>

      <h2>Tier snapshots</h2>
      {view.snapshots.length === 0 ? (
        <p>No tier snapshots yet.</p>
      ) : (
        <ul>
          {view.snapshots.map((snapshot) => (
            <li key={snapshot.id}>
              {snapshot.effectiveFrom}: {snapshot.lockedHouseholdCount} locked · tier{" "}
              {snapshot.tierId} · {snapshot.reason}
            </li>
          ))}
        </ul>
      )}

      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}

      {view.activeCommitment ? (
        <section>
          <h2>Your commitment</h2>
          <p>
            {view.activeCommitment.kind} · {view.activeCommitment.status}
            {view.activeCommitment.startDate
              ? ` · starts ${view.activeCommitment.startDate}`
              : ""}
          </p>
          {view.activeCommitment.status === "open" ? (
            <>
              <Form method="post">
                <input type="hidden" name="intent" value="lock" />
                <input
                  type="hidden"
                  name="commitmentId"
                  value={view.activeCommitment.id}
                />
                <button type="submit">Lock in</button>
              </Form>
              <Form method="post">
                <input type="hidden" name="intent" value="withdraw" />
                <input
                  type="hidden"
                  name="commitmentId"
                  value={view.activeCommitment.id}
                />
                <button type="submit">Withdraw soft commitment</button>
              </Form>
            </>
          ) : null}
          {view.activeCommitment.status === "locked" ? (
            <>
              {view.activeCommitment.contractId ? (
                <p>
                  <Link
                    to={`/communities/${loaderData.communityId}/contracts/${view.activeCommitment.contractId}`}
                  >
                    View contract
                  </Link>
                </p>
              ) : null}
              <Form method="post">
                <input type="hidden" name="intent" value="cancel" />
                <input
                  type="hidden"
                  name="commitmentId"
                  value={view.activeCommitment.id}
                />
                <button type="submit">Cancel commitment</button>
              </Form>
            </>
          ) : null}
        </section>
      ) : null}

      {view.canCommit && !view.activeCommitment && offer.status === "open" ? (
        <section>
          <h2>Existing-contract check</h2>
          <p>
            Required before any commitment, including a new commitment after cancel
            or withdraw. File upload to private storage is deferred; questionnaire
            answers are stored now. Upload checks record a key and SHA-256 only.
          </p>
          <Form method="post">
            <input type="hidden" name="intent" value="check" />
            <label>
              Method
              <select name="method" defaultValue="questionnaire">
                <option value="questionnaire">Questionnaire</option>
                <option value="upload">Upload</option>
              </select>
            </label>
            <label>
              Existing contract?
              <select name="hasExistingContract" defaultValue="false">
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </label>
            <label>
              Existing contract end date
              <input type="date" name="existingContractEndDate" />
            </label>
            <label>
              Answers JSON
              <input type="text" name="answersJson" defaultValue="{}" />
            </label>
            <label>
              Upload key (deferred R2)
              <input type="text" name="uploadR2Key" />
            </label>
            <label>
              Upload SHA-256
              <input type="text" name="uploadSha256" />
            </label>
            <button type="submit">Save check</button>
          </Form>

          {view.unusedChecks.length > 0 ? (
            <>
              <h2>Commit</h2>
              {overlapWarning ? <p>{overlapWarning}</p> : null}
              <Form method="post">
                <input type="hidden" name="intent" value="commit" />
                <label>
                  Check
                  <select
                    name="existingContractCheckId"
                    defaultValue={view.unusedChecks[0]?.id}
                  >
                    {view.unusedChecks.map((check) => (
                      <option key={check.id} value={check.id}>
                        {check.id} · {check.method}
                      </option>
                    ))}
                  </select>
                </label>
                {offer.commitmentModes !== "hard" ? (
                  <label>
                    Soft target tier
                    <select
                      name="targetTierId"
                      defaultValue={
                        loaderData.tiers[loaderData.tiers.length - 1]?.id
                      }
                    >
                      {loaderData.tiers.map((tier) => (
                        <option key={tier.id} value={tier.id}>
                          Tier {tier.position}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <input type="hidden" name="targetTierId" value="" />
                )}
                <label>
                  Later start date (hard only)
                  <input type="date" name="startDate" />
                </label>
                {offer.commitmentModes !== "hard" ? (
                  <button type="submit" name="kind" value="soft">
                    Soft commit
                  </button>
                ) : null}
                {offer.commitmentModes !== "soft" ? (
                  <button type="submit" name="kind" value="hard">
                    Hard commit
                  </button>
                ) : null}
              </Form>
            </>
          ) : (
            <p>Save an existing-contract check before committing.</p>
          )}
        </section>
      ) : null}

      {view.ownCommitments.length > 0 ? (
        <section>
          <h2>Your commitment history</h2>
          <ul>
            {view.ownCommitments.map((row) => (
              <li key={row.id}>
                {row.id} · {row.kind} · {row.status}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <h2>Fee config</h2>
      <ul>
        {offer.feeConfig.scenarios.map((scenario) => (
          <li key={scenario.scenario}>
            {scenario.scenario}: {scenario.payer} pays {scenario.amount} ({scenario.type})
          </li>
        ))}
      </ul>
      <p>
        <Link to={`/communities/${loaderData.communityId}/offers`}>Back to offers</Link>
      </p>
    </main>
  );
}
