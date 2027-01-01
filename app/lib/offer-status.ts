export type OfferStatus = "draft" | "open" | "withdrawn" | "closed";

const ALLOWED: Record<OfferStatus, readonly OfferStatus[]> = {
  draft: ["open"],
  open: ["closed", "withdrawn"],
  closed: [],
  withdrawn: [],
};

export class OfferStatusError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = "OfferStatusError";
  }
}

export function canTransitionOffer(from: OfferStatus, to: OfferStatus): boolean {
  return ALLOWED[from].includes(to);
}

export function assertOfferTransition(from: OfferStatus, to: OfferStatus): void {
  if (!canTransitionOffer(from, to)) {
    throw new OfferStatusError(`Offer cannot move from ${from} to ${to}.`);
  }
}

export function isOfferStatus(value: string): value is OfferStatus {
  return value === "draft" || value === "open" || value === "withdrawn" || value === "closed";
}
