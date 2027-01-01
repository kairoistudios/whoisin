export type ContractTierLine = {
  position: number;
  minHouseholds: number;
  maxHouseholds: number | null;
  priceCents: number;
  currency: string;
  priceUnit: string;
  serviceLevel: string;
  duration: string | null;
  serviceModel: string | null;
};

export type ContractRenderInput = {
  templateId: string;
  templateVersion: number;
  templateBody: string;
  legalReviewStatus: string;
  communityId: string;
  communityName: string;
  offerId: string;
  offerTitle: string;
  vendorId: string;
  vendorName: string;
  householdId: string;
  householdAddress: string;
  homeownerMembershipId: string;
  homeownerName: string;
  homeownerEmail: string;
  commitmentId: string;
  commitmentKind: string;
  startDate: string | null;
  tiers: ContractTierLine[];
};

function tierRange(tier: ContractTierLine): string {
  if (tier.maxHouseholds === null) {
    return `${tier.minHouseholds}+`;
  }
  return `${tier.minHouseholds}-${tier.maxHouseholds}`;
}

/**
 * Deterministic canonical contract text. Same inputs always produce the same
 * bytes, so the SHA-256 of this string is the signed-content hash while R2
 * PDF storage is deferred.
 */
export function renderContractDocument(input: ContractRenderInput): string {
  const tiers = [...input.tiers].sort((a, b) => a.position - b.position);
  const lines = [
    "WHO IS IN CONTRACT",
    "PENDING LEGAL REVIEW. Placeholder financial and legal copy. Not for real homeowners.",
    "",
    `Template: ${input.templateId} version ${input.templateVersion}`,
    `Template legal review: ${input.legalReviewStatus}`,
    `Community: ${input.communityName} (${input.communityId})`,
    `Offer: ${input.offerTitle} (${input.offerId})`,
    `Vendor: ${input.vendorName} (${input.vendorId})`,
    `Household: ${input.householdAddress} (${input.householdId})`,
    `Homeowner: ${input.homeownerName} <${input.homeownerEmail}> (${input.homeownerMembershipId})`,
    `Commitment: ${input.commitmentId} (${input.commitmentKind})`,
    `Start date: ${input.startDate ?? "on lock"}`,
    "",
    "This contract binds the homeowner to the offer's tier schedule, not to a fixed price.",
    "Each service period is priced at the tier in effect when the period starts.",
    "If the locked household count changes, the new price applies from the next service.",
    "",
    "Tier schedule:",
    ...tiers.map((tier) => {
      const extras = [tier.duration, tier.serviceModel].filter(Boolean).join(" · ");
      return `- position ${tier.position}: ${tierRange(tier)} households, ${tier.priceCents} ${tier.currency} ${tier.priceUnit}, ${tier.serviceLevel}${extras ? ` · ${extras}` : ""}`;
    }),
    "",
    "Template body:",
    input.templateBody.replaceAll("\r\n", "\n").trimEnd(),
    "",
  ];
  return lines.join("\n");
}
