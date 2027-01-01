export type ContractStatus =
  | "draft"
  | "awaiting_signature"
  | "signed"
  | "void"
  | "ended";

export type SignerRole = "homeowner" | "vendor";
export type SignatureProviderName = "in_house" | "dropbox_sign";
export type LegalReviewStatus = "not_reviewed" | "reviewed";

export const CONSENT_TEXT_VERSION = "v1-pending-legal-review";

export const CONSENT_TEXT = [
  "PENDING LEGAL REVIEW. Placeholder consent only. This is not legal advice and is not for real homeowners.",
  "I agree to use electronic records and an electronic signature for this contract.",
  "I have viewed the contract content identified by the SHA-256 shown on this page.",
].join(" ");

export const PLACEHOLDER_TEMPLATE_BODY = [
  "PLACEHOLDER TEMPLATE TEXT. Pending legal review.",
  "This is not a real contract and must not be used with real homeowners.",
].join("\n");

export const PRE_SIGNED_CONTRACT_STATUSES: readonly ContractStatus[] = [
  "draft",
  "awaiting_signature",
];

export function isContractStatus(value: string): value is ContractStatus {
  return (
    value === "draft" ||
    value === "awaiting_signature" ||
    value === "signed" ||
    value === "void" ||
    value === "ended"
  );
}

export function isSignerRole(value: string): value is SignerRole {
  return value === "homeowner" || value === "vendor";
}

export function canSignContract(status: string): boolean {
  return status === "awaiting_signature" || status === "draft";
}

/** Signing is allowed only while the commitment is locked and the contract is unsigned. */
export function contractIsSignable(input: {
  contractStatus: string;
  commitmentStatus: string | null | undefined;
}): boolean {
  return input.commitmentStatus === "locked" && canSignContract(input.contractStatus);
}

export function contractStorageKey(communityId: string, contractId: string): string {
  return `${communityId}/contracts/${contractId}.txt`;
}
