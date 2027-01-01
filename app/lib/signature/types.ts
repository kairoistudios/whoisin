import type { SignatureProviderName, SignerRole } from "../contracts";

export type SignCommand = {
  contractId: string;
  signerRole: SignerRole;
  signerUserId: string;
  signerEmail: string;
  consentTextVersion: string;
  consentCheckedAt: string;
  contractSha256: string;
  ip: string;
  userAgent: string;
};

export type RecordedSignature = {
  id: string;
  provider: SignatureProviderName;
  providerRef: string | null;
  signedAt: string;
};

export interface SignatureProvider {
  readonly name: SignatureProviderName;
  sign(command: SignCommand): Promise<RecordedSignature>;
}
