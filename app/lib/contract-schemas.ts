import { z } from "zod";
import { CONSENT_TEXT_VERSION } from "./contracts";

export const signContractSchema = z.object({
  consent: z.enum(["true", "on", "1"]),
  consentTextVersion: z.literal(CONSENT_TEXT_VERSION),
  contractSha256: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, "sha256 must be a 64-character hex digest."),
});
