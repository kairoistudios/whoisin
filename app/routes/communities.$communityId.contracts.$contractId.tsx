import { Form, Link, useActionData } from "react-router";
import type { Route } from "./+types/communities.$communityId.contracts.$contractId";
import { signContractSchema } from "~/lib/contract-schemas";
import { CONSENT_TEXT, CONSENT_TEXT_VERSION } from "~/lib/contracts";
import { getContractForActor, signContract } from "~/lib/contracts.server";
import { getRequestServices } from "~/lib/context.server";
import { requireActor } from "~/lib/guards.server";
import {
  assertSameOrigin,
  clientIp,
  errorMessage,
  parseFormOrBadRequest,
} from "~/lib/http.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Contract · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  const contract = await getContractForActor(
    services.db,
    actor,
    params.communityId,
    params.contractId,
    { auditView: true, ip: clientIp(request) },
  );
  return {
    communityId: params.communityId,
    contract,
    consentText: CONSENT_TEXT,
    consentTextVersion: CONSENT_TEXT_VERSION,
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  try {
    const form = parseFormOrBadRequest(signContractSchema, await request.formData());
    await signContract(services.db, actor, {
      communityId: params.communityId,
      contractId: params.contractId,
      consent: true,
      consentTextVersion: form.consentTextVersion,
      contractSha256: form.contractSha256,
      ip: clientIp(request),
      userAgent: request.headers.get("user-agent") ?? "unknown",
    });
    return { ok: true as const, message: "Contract signed." };
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function ContractDetail({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  const { contract } = loaderData;
  return (
    <main>
      <h1>Contract</h1>
      <p>
        PENDING LEGAL REVIEW. Placeholder contract copy. This is not a real
        contract and is not for real homeowners.
      </p>
      <p>
        Status: {contract.status}. Template version {contract.templateVersion}.
      </p>
      <p>
        SHA-256 of the exact contract content: <code>{contract.sha256}</code>
      </p>
      <p>
        Storage key for later private R2 use: <code>{contract.pdfR2Key}</code>
      </p>
      <p>
        <a
          href={`/communities/${loaderData.communityId}/contracts/${contract.id}/document`}
        >
          Download contract content
        </a>
      </p>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      <h2>Contract content</h2>
      <pre>{contract.renderedBody}</pre>
      {contract.signatures.length > 0 ? (
        <section>
          <h2>Signature records</h2>
          <ul>
            {contract.signatures.map((signature) => (
              <li key={signature.id}>
                {signature.signerRole} · {signature.signerEmail} ·{" "}
                {signature.signedAt} · {signature.provider} · hash{" "}
                {signature.contractSha256}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {contract.canSign ? (
        <section>
          <h2>Click to sign</h2>
          <Form method="post">
            <input
              type="hidden"
              name="consentTextVersion"
              value={loaderData.consentTextVersion}
            />
            <input type="hidden" name="contractSha256" value={contract.sha256} />
            <label>
              <input type="checkbox" name="consent" value="true" required />{" "}
              {loaderData.consentText}
            </label>
            <button type="submit">Sign contract</button>
          </Form>
        </section>
      ) : null}
      <p>
        <Link to={`/communities/${loaderData.communityId}/offers/${contract.offerId}`}>
          Back to offer
        </Link>
      </p>
    </main>
  );
}
