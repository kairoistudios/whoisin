import { describe, expect, it } from "vitest";
import {
  snapshotAtPeriodStart,
  snapshotNeeded,
  tierForLockedCount,
} from "../app/lib/tier-engine";
import {
  countsTowardTier,
  initialStatusForKind,
  isActiveCommitmentStatus,
  isTerminalCommitmentStatus,
} from "../app/lib/commitments";

const schedule = [
  {
    id: "tier-0",
    position: 0,
    minHouseholds: 0,
    maxHouseholds: 1,
    priceCents: 4500,
    currency: "USD",
    priceUnit: "per_visit",
    serviceLevel: "Base",
  },
  {
    id: "tier-1",
    position: 1,
    minHouseholds: 2,
    maxHouseholds: 4,
    priceCents: 3500,
    currency: "USD",
    priceUnit: "per_visit",
    serviceLevel: "Next",
  },
  {
    id: "tier-2",
    position: 2,
    minHouseholds: 5,
    maxHouseholds: null,
    priceCents: 2900,
    currency: "USD",
    priceUnit: "per_visit",
    serviceLevel: "Best",
  },
];

describe("tier engine boundaries", () => {
  it("places counts on inclusive contiguous bands, including 0 and the open end", () => {
    expect(tierForLockedCount(schedule, 0).id).toBe("tier-0");
    expect(tierForLockedCount(schedule, 1).id).toBe("tier-0");
    expect(tierForLockedCount(schedule, 2).id).toBe("tier-1");
    expect(tierForLockedCount(schedule, 4).id).toBe("tier-1");
    expect(tierForLockedCount(schedule, 5).id).toBe("tier-2");
    expect(tierForLockedCount(schedule, 40).id).toBe("tier-2");
  });

  it("rejects a negative or non-integer locked count", () => {
    expect(() => tierForLockedCount(schedule, -1)).toThrow(/non-negative integer/);
    expect(() => tierForLockedCount(schedule, 1.5)).toThrow(/non-negative integer/);
  });
});

describe("snapshot writes", () => {
  it("writes when the count or the tier changes, including the first snapshot", () => {
    expect(
      snapshotNeeded(null, { lockedHouseholdCount: 1, tierId: "tier-0" }),
    ).toBe(true);
    expect(
      snapshotNeeded(
        { lockedHouseholdCount: 1, tierId: "tier-0" },
        { lockedHouseholdCount: 1, tierId: "tier-0" },
      ),
    ).toBe(false);
    expect(
      snapshotNeeded(
        { lockedHouseholdCount: 1, tierId: "tier-0" },
        { lockedHouseholdCount: 2, tierId: "tier-1" },
      ),
    ).toBe(true);
    expect(
      snapshotNeeded(
        { lockedHouseholdCount: 2, tierId: "tier-1" },
        { lockedHouseholdCount: 3, tierId: "tier-1" },
      ),
    ).toBe(true);
  });

  it("prices a period from the snapshot in effect at period start", () => {
    const snapshots = [
      {
        id: "snap-1",
        tierId: "tier-0",
        lockedHouseholdCount: 1,
        effectiveFrom: "2027-01-01T00:00:00.000Z",
        createdAt: "2027-01-01T00:00:00.000Z",
      },
      {
        id: "snap-2",
        tierId: "tier-1",
        lockedHouseholdCount: 2,
        effectiveFrom: "2027-02-01T00:00:00.000Z",
        createdAt: "2027-02-01T00:00:00.000Z",
      },
    ];
    expect(snapshotAtPeriodStart(snapshots, "2027-01-15T00:00:00.000Z")?.id).toBe(
      "snap-1",
    );
    expect(snapshotAtPeriodStart(snapshots, "2027-02-01T00:00:00.000Z")?.id).toBe(
      "snap-2",
    );
    expect(snapshotAtPeriodStart(snapshots, "2026-12-01T00:00:00.000Z")).toBeNull();
  });
});

describe("commitment status rules", () => {
  it("treats open and locked as active and canceled and withdrawn as terminal", () => {
    expect(isActiveCommitmentStatus("open")).toBe(true);
    expect(isActiveCommitmentStatus("locked")).toBe(true);
    expect(isTerminalCommitmentStatus("canceled")).toBe(true);
    expect(isTerminalCommitmentStatus("withdrawn")).toBe(true);
    expect(countsTowardTier("locked")).toBe(true);
    expect(countsTowardTier("open")).toBe(false);
    expect(countsTowardTier("canceled")).toBe(false);
    expect(initialStatusForKind("soft")).toBe("open");
    expect(initialStatusForKind("hard")).toBe("locked");
  });
});
