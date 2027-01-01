import { describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { createAuth } from "../app/lib/auth.server";
import { assertAuthorized, authorize } from "../app/lib/authz";
import { getCommunityForActor } from "../app/lib/communities.server";
import { enrollHomeowner, decideMembership } from "../app/lib/enrollment.server";
import { getMembership } from "../app/lib/guards.server";
import { emailSchema } from "../app/lib/http.server";
import { requestMagicLink } from "../app/lib/magic-link.server";
import {
  assertRecipientAllowed,
  createFallbackMailer,
  createMailer,
  createMemoryMailer,
  MailerError,
} from "../app/lib/mailer";
import { createCloudflareMailer } from "../app/lib/mailer/cloudflare";
import { createResendMailer } from "../app/lib/mailer/resend";
import {
  consumeMagicLinkRateLimit,
  MAGIC_LINK_EMAIL_LIMIT,
  RateLimitError,
} from "../app/lib/rate-limit.server";
import { memberships, users } from "../app/db/schema";
import { openTestDb } from "./helpers/db";

const AUTH_ENV = {
  ENVIRONMENT: "local",
  BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-12",
  BETTER_AUTH_URL: "http://localhost:5173",
};

function actor(overrides: Partial<{ userId: string; email: string; name: string }> = {}) {
  return {
    userId: overrides.userId ?? "01SYN0WNERAAAA000000000001",
    email: overrides.email ?? "avery.homeowner@example.com",
    name: overrides.name ?? "Avery Homeowner",
    platformRole: "none" as const,
    disabledAt: null,
  };
}

describe("magic link auth", () => {
  it("requests a magic link, records it in the memory mailer, and creates a session", async () => {
    const db = openTestDb(true);
    const mailer = createMemoryMailer();
    const auth = createAuth({ db, env: AUTH_ENV, mailer });
    const request = new Request("http://localhost:5173/sign-in", {
      headers: { origin: "http://localhost:5173" },
    });

    await requestMagicLink({
      auth,
      db,
      env: { ENVIRONMENT: "local", EMAIL_ENFORCE_ALLOWLIST: "false" },
      request,
      email: "avery.homeowner@example.com",
      callbackURL: "/",
      ip: "203.0.113.10",
    });

    expect(mailer.messages).toHaveLength(1);
    const urlMatch = mailer.messages[0]?.text.match(/https?:\/\/\S+/);
    expect(urlMatch?.[0]).toBeTruthy();
    const verifyUrl = urlMatch![0]!;
    const token = new URL(verifyUrl).searchParams.get("token");
    expect(token).toBeTruthy();

    const verifyResponse = await auth.handler(
      new Request(verifyUrl, {
        headers: { origin: "http://localhost:5173" },
      }),
    );
    expect(verifyResponse.status).toBeGreaterThanOrEqual(200);
    expect(verifyResponse.status).toBeLessThan(400);
    const cookie = verifyResponse.headers.get("set-cookie");
    expect(cookie).toBeTruthy();

    const session = await auth.api.getSession({
      headers: new Headers({ cookie: cookie!.split(";")[0]! }),
    });
    expect(session?.user.email).toBe("avery.homeowner@example.com");
  });

  it("rejects an unverified recipient when the dev/demo allowlist is enforced", () => {
    expect(() =>
      assertRecipientAllowed(
        {
          ENVIRONMENT: "dev",
          EMAIL_ENFORCE_ALLOWLIST: "true",
          EMAIL_ALLOWED_RECIPIENTS: "verified@example.test",
        },
        "stranger@example.com",
      ),
    ).toThrow(MailerError);

    try {
      assertRecipientAllowed(
        {
          ENVIRONMENT: "demo",
          EMAIL_ENFORCE_ALLOWLIST: "true",
          EMAIL_ALLOWED_RECIPIENTS: "verified@example.test",
        },
        "stranger@example.com",
      );
    } catch (error) {
      expect(error).toBeInstanceOf(MailerError);
      expect((error as MailerError).message).toMatch(/verified destination/i);
    }
  });

  it("falls back from Cloudflare Email Sending to Resend when the primary fails", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    const primary = createCloudflareMailer(
      {
        send: async () => {
          throw Object.assign(new Error("primary down"), { code: "EMAIL_SEND_FAILED" });
        },
      },
      "noreply@example.test",
    );
    const fallback = createResendMailer(
      "re_test_key",
      "noreply@example.test",
      fetchImpl as unknown as typeof fetch,
    );
    const mailer = createFallbackMailer(primary, fallback);
    await mailer.send({
      to: "avery.homeowner@example.com",
      subject: "Sign in",
      text: "link",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const call = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.stringify(call[1]?.headers ?? {})).toContain("re_test_key");
  });

  it("rate-limits magic-link requests per email", async () => {
    const db = openTestDb();
    for (let i = 0; i < MAGIC_LINK_EMAIL_LIMIT; i += 1) {
      await consumeMagicLinkRateLimit(db, {
        email: "avery.homeowner@example.com",
        ip: `203.0.113.${i + 1}`,
      });
    }
    await expect(
      consumeMagicLinkRateLimit(db, {
        email: "avery.homeowner@example.com",
        ip: "203.0.113.99",
      }),
    ).rejects.toBeInstanceOf(RateLimitError);
  });

  it("rejects bad email input with Zod", () => {
    expect(() => emailSchema.parse("not-an-email")).toThrow();
    expect(() => emailSchema.parse("")).toThrow();
  });
});

describe("enrollment and authorization", () => {
  it("auto-matches a resident record and otherwise waits for admin approval", async () => {
    const db = openTestDb(true);

    await db.insert(users).values({
      id: "01TESTNEWMATCH000000000001",
      email: "drew.homeowner@example.com",
      name: "Drew Homeowner",
      platformRole: "none",
      createdAt: "2027-01-02T00:00:00.000Z",
      emailVerified: true,
      updatedAt: "2027-01-02T00:00:00.000Z",
    });
    await db.insert(users).values({
      id: "01TESTNEWPEND0000000000001",
      email: "erin.homeowner@example.com",
      name: "Erin Homeowner",
      platformRole: "none",
      createdAt: "2027-01-02T00:00:00.000Z",
      emailVerified: true,
      updatedAt: "2027-01-02T00:00:00.000Z",
    });

    const { residentRecords } = await import("../app/db/schema");
    await db.insert(residentRecords).values({
      id: "01TESTRESIDENTMATCH0000001",
      communityId: "01SYNC0MMVNTY0000000000001",
      importId: "01SYN1MP0RT000000000000001",
      normalizedName: "drew homeowner",
      normalizedAddress: "104 example street",
      normalizedEmail: "drew.homeowner@example.com",
      rawR2Key: "deferred/synthetic",
      createdAt: "2027-01-02T00:00:00.000Z",
    });

    const matched = await enrollHomeowner(
      db,
      actor({
        userId: "01TESTNEWMATCH000000000001",
        email: "drew.homeowner@example.com",
        name: "Drew Homeowner",
      }),
      {
        communityId: "01SYNC0MMVNTY0000000000001",
        name: "Drew Homeowner",
        address: "104 Example Street",
        email: "drew.homeowner@example.com",
        agreed: true,
      },
    );
    expect(matched.status).toBe("approved");

    const pending = await enrollHomeowner(
      db,
      actor({
        userId: "01TESTNEWPEND0000000000001",
        email: "erin.homeowner@example.com",
        name: "Erin Homeowner",
      }),
      {
        communityId: "01SYNC0MMVNTY0000000000001",
        name: "Erin Homeowner",
        address: "999 unknown street",
        email: "erin.homeowner@example.com",
        agreed: true,
      },
    );
    expect(pending.status).toBe("pending");

    await decideMembership(
      db,
      actor({
        userId: "01SYNADM1N0000000000000001",
        email: "alex.admin@example.com",
        name: "Alex Admin",
      }),
      {
        communityId: "01SYNC0MMVNTY0000000000001",
        membershipId: pending.id,
        decision: "approved",
      },
    );
    const decided = await getMembership(
      db,
      "01SYNC0MMVNTY0000000000001",
      "01TESTNEWPEND0000000000001",
    );
    expect(decided?.status).toBe("approved");
  });

  it("denies community reads across communities and honors role checks", async () => {
    const db = openTestDb(true);
    const { communities } = await import("../app/db/schema");
    await db.insert(communities).values({
      id: "01SYNC0MMVNTYB000000000002",
      name: "Example Pines",
      slug: "example-pines",
      status: "active",
      inviteTokenHash: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      createdBy: "01SYNP1ATF0RM0000000000001",
      createdAt: "2027-01-01T00:00:00.000Z",
    });

    const homeowner = actor();
    const communityA = await getCommunityForActor(
      db,
      homeowner,
      "01SYNC0MMVNTY0000000000001",
    );
    expect(communityA?.id).toBe("01SYNC0MMVNTY0000000000001");

    const communityB = await getCommunityForActor(
      db,
      homeowner,
      "01SYNC0MMVNTYB000000000002",
    );
    expect(communityB).toBeNull();

    const membership = await getMembership(
      db,
      "01SYNC0MMVNTY0000000000001",
      homeowner.userId,
    );
    expect(
      authorize(homeowner, "membership.approve", {
        communityId: "01SYNC0MMVNTY0000000000001",
        membership,
      }),
    ).toBe(false);

    const adminMembership = await getMembership(
      db,
      "01SYNC0MMVNTY0000000000001",
      "01SYNADM1N0000000000000001",
    );
    expect(
      authorize(
        actor({
          userId: "01SYNADM1N0000000000000001",
          email: "alex.admin@example.com",
          name: "Alex Admin",
        }),
        "membership.approve",
        {
          communityId: "01SYNC0MMVNTY0000000000001",
          membership: adminMembership,
        },
      ),
    ).toBe(true);

    expect(
      authorize(
        {
          userId: "01SYNP1ATF0RM0000000000001",
          email: "pat.platform@example.test",
          name: "Pat Platform",
          platformRole: "platform_team",
          disabledAt: null,
        },
        "resident.import",
      ),
    ).toBe(true);

    try {
      assertAuthorized(homeowner, "membership.approve", {
        communityId: "01SYNC0MMVNTY0000000000001",
        membership,
      });
      throw new Error("expected forbidden");
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      expect((error as Response).status).toBe(403);
    }
  });
});

describe("mailer config", () => {
  it("uses the memory mailer for local config", async () => {
    const memory = createMemoryMailer();
    const mailer = createMailer(
      { ENVIRONMENT: "local", MAILER_IMPLEMENTATION: "memory" },
      { memoryMailer: memory },
    );
    await mailer.send({
      to: "avery.homeowner@example.com",
      subject: "Hi",
      text: "Hello",
    });
    expect(memory.messages).toHaveLength(1);
  });
});

// Keep memberships import used so tree-shaking in tests stays honest.
void memberships;
void eq;
