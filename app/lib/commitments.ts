export type CommitmentKind = "soft" | "hard";
export type CommitmentStatus = "open" | "locked" | "canceled" | "withdrawn";
export type ActiveCommitmentStatus = "open" | "locked";
export type TerminalCommitmentStatus = "canceled" | "withdrawn";
export type ExistingContractMethod = "upload" | "questionnaire";
export type OfferCommitmentModes = "soft" | "hard" | "both";
export type TierSnapshotReason =
  | "commitment_locked"
  | "commitment_canceled"
  | "offer_withdrawn"
  | "manual";

export const ACTIVE_COMMITMENT_STATUSES: readonly ActiveCommitmentStatus[] = [
  "open",
  "locked",
];
export const TERMINAL_COMMITMENT_STATUSES: readonly TerminalCommitmentStatus[] = [
  "canceled",
  "withdrawn",
];

export function isCommitmentKind(value: string): value is CommitmentKind {
  return value === "soft" || value === "hard";
}

export function isCommitmentStatus(value: string): value is CommitmentStatus {
  return (
    value === "open" ||
    value === "locked" ||
    value === "canceled" ||
    value === "withdrawn"
  );
}

export function isActiveCommitmentStatus(
  status: string,
): status is ActiveCommitmentStatus {
  return status === "open" || status === "locked";
}

export function isTerminalCommitmentStatus(
  status: string,
): status is TerminalCommitmentStatus {
  return status === "canceled" || status === "withdrawn";
}

/** Only locked commitments count toward the tier. Soft `open` rows never count. */
export function countsTowardTier(status: string): boolean {
  return status === "locked";
}

export function offerAllowsKind(
  modes: string,
  kind: CommitmentKind,
): boolean {
  return modes === "both" || modes === kind;
}

export function initialStatusForKind(kind: CommitmentKind): ActiveCommitmentStatus {
  return kind === "hard" ? "locked" : "open";
}
