import type { AppDb } from "~/db/types";
import { createInHouseSignatureProvider } from "./in-house";
import type { SignatureProvider } from "./types";

export type { RecordedSignature, SignCommand, SignatureProvider } from "./types";

/** v1 uses the in-house provider only. A paid vendor stays behind this factory. */
export function getSignatureProvider(db: AppDb): SignatureProvider {
  return createInHouseSignatureProvider(db);
}
