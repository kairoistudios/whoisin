import { signatureRecords } from "~/db/schema";
import type { AppDb } from "~/db/types";
import { createId, nowIso } from "../ids";
import type { RecordedSignature, SignCommand, SignatureProvider } from "./types";

/** In-house click-to-sign. Writes an immutable SignatureRecord and nothing else. */
export function createInHouseSignatureProvider(db: AppDb): SignatureProvider {
  return {
    name: "in_house",
    async sign(command: SignCommand): Promise<RecordedSignature> {
      const id = createId();
      const signedAt = nowIso();
      await db.insert(signatureRecords).values({
        id,
        contractId: command.contractId,
        signerRole: command.signerRole,
        signerUserId: command.signerUserId,
        signerEmail: command.signerEmail.toLowerCase(),
        consentTextVersion: command.consentTextVersion,
        consentCheckedAt: command.consentCheckedAt,
        contractSha256: command.contractSha256.toLowerCase(),
        signedAt,
        ip: command.ip,
        userAgent: command.userAgent,
        provider: "in_house",
        providerRef: null,
      });
      return {
        id,
        provider: "in_house",
        providerRef: null,
        signedAt,
      };
    },
  };
}
