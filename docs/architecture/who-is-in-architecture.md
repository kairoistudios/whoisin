# Who Is In: system architecture (v1)

Repo: `kairoistudios/whoisin`
Source scope: `docs/scope/who-is-in-scope.md` at commit `6a5f1a0` (confirmed by Johnny on 2027-01-01).
Owner: architecture-designer. Status: **Irreversible decisions confirmed by Johnny Ramondino on 2027-01-01.**
Written 2027-01-01.

Anything not stated in the scope is marked **assumption, pending scope-interrogator**. Anything not checked against a primary source is marked **not verified**.

---

## 1. Core data shapes

Conventions: IDs are text ULIDs. Timestamps are UTC ISO strings. Money is integer cents plus a currency code. Every tenant-owned row carries `community_id`. Deletes are soft (`deleted_at`) on mutable tables. `SignatureRecord` and `AuditLog` are append-only (enforced by trigger) and have no `deleted_at`. Every money field (`Tier.price`, `PaymentRecord.amount`) has a sibling `currency` (ISO 4217, default `USD`).

```ts
type Id = string;
type Ts = string; // ISO 8601 UTC

// ---------- Identity and communities ----------

interface User {
  id: Id;
  email: string;            // normalized lowercase; unique
  name: string;
  phone?: string;           // stored only if given; never used for SMS in v1
  platform_role: "none" | "platform_team";
  created_at: Ts;
  disabled_at?: Ts;
}

interface Community {
  id: Id;
  name: string;
  slug: string;             // used in invite links
  status: "requested" | "active" | "archived"; // new communities set up manually by platform team
  invite_token_hash: string; // administrator invite link; rotatable
  current_admin_membership_id?: Id;
  created_by: Id;           // platform team user
  created_at: Ts;
}

interface Household {
  id: Id;
  community_id: Id;
  normalized_address: string; // unique per community
  created_at: Ts;
}
// Assumption, pending scope-interrogator: commitments are counted per household, so
// Household exists and Membership links a user to one household.

interface Membership {
  id: Id;
  community_id: Id;
  user_id: Id;
  household_id?: Id;
  role: "homeowner" | "admin";
  status: "pending" | "approved" | "rejected";
  approval_source?: "auto_match" | "admin";
  matched_resident_record_id?: Id;
  financial_implications_agreed_at?: Ts; // invite link includes this agreement
  financial_implications_version?: string;
  decided_by?: Id;
  decided_at?: Ts;
  created_at: Ts;
}
// Unique (community_id, user_id). A user may belong to more than one community.

interface ResidentRecord {
  id: Id;
  community_id: Id;
  import_id: Id;            // ResidentImport
  normalized_name: string;
  normalized_address: string;
  normalized_email?: string;
  raw_r2_key: string;       // original CSV row lives in the private import file
  created_at: Ts;
}

interface ResidentImport {
  id: Id;
  community_id: Id;
  r2_key: string;           // private bucket
  row_count: number;
  source_note: string;      // where the list came from
  consent_status: "not_verified" | "board_consent_recorded"; // default not_verified (O.C.G.A. 14-3-1605 note)
  imported_by: Id;          // platform team
  imported_at: Ts;
}

interface AdminChangeEvent {
  id: Id;
  community_id: Id;
  previous_admin_membership_id?: Id;
  new_admin_membership_id: Id;
  changed_by: Id;           // platform team
  reason?: string;
  created_at: Ts;
}

interface AdminConcern {
  id: Id;
  community_id: Id;
  raised_by_membership_id: Id;
  body: string;
  status: "open" | "reviewed" | "closed";
  created_at: Ts;
}

// ---------- Vendors and categories ----------

interface Vendor {
  id: Id;
  business_name: string;
  contact_user_ids: Id[];   // via VendorUser join
  service_area: string;
  platform_review_status: "pending" | "approved" | "rejected";
  reviewed_by?: Id;
  reviewed_at?: Ts;
  stripe_account_id?: string; // future; unused while payments flag is off
  created_at: Ts;
}

interface VendorApplication {
  id: Id;
  vendor_id?: Id;
  source: "preapproved_invite" | "request";
  invite_token_hash?: string;
  services: string[];
  service_area: string;
  contact_email: string;
  status: "submitted" | "in_review" | "approved" | "rejected";
  created_at: Ts;
}
// Platform gate: a pre-approved invite is issued by the platform team after its review, so claiming it
// sets Vendor.platform_review_status = "approved" (reviewed_by = the invite's issuer). A "request"
// application always waits for platform review. Either way, each community must still approve the
// vendor (VendorCommunityApproval) before it can appear on that community's offers.

interface VendorCommunityApproval {
  id: Id;
  community_id: Id;
  vendor_id: Id;
  status: "pending" | "approved" | "rejected" | "revoked";
  decided_by?: Id;          // community admin
  decided_at?: Ts;
}
// Unique (community_id, vendor_id). Status changes update the row in place.

interface Category {
  id: Id;
  name: string;
  kind: "recurring" | "one_time" | "subscription"; // subscription = non-home subscription (demo at least)
  model: "service" | "project";
  config: Record<string, unknown>; // configurable per category (units, questionnaire template, etc.)
  review_status: "pending" | "approved" | "rejected"; // platform team reviews every new category
  created_by: Id;
}
// Only the platform team creates categories. New ones start "pending" and need an explicit platform
// review before offers can use them. Vendors and administrators can't create categories in v1.

// ---------- Offers and tiers ----------

interface Offer {
  id: Id;
  community_id: Id;
  category_id: Id;
  vendor_id: Id;
  title: string;
  description: string;
  commitment_modes: "soft" | "hard" | "both";
  status: "draft" | "open" | "withdrawn" | "closed";
  fee_config: FeeConfig;    // configurable per offer and per scenario
  contract_template_id: Id;
  posted_by_membership_id?: Id; // community admin posts the offer
  opens_at?: Ts;
  closes_at?: Ts;
  withdrawn_at?: Ts;
  created_at: Ts;
}

interface FeeConfig {
  scenarios: Array<{
    scenario: string;       // e.g. "pilot_offplatform", "stripe_card", "stripe_ach"
    payer: "homeowner" | "vendor" | "platform";
    type: "flat" | "percent";
    amount: number;         // cents or basis points
  }>;
}

interface Tier {
  id: Id;
  offer_id: Id;
  position: number;         // 0 = base tier; unique per offer among rows WHERE deleted_at IS NULL
  min_households: number;   // inclusive; position 0 starts at 0
  max_households?: number;  // inclusive; null = no upper bound (last tier only)
  price_cents: number;
  price_unit: string;       // e.g. "per_visit", "per_month", "per_project"
  service_level: string;
  duration?: string;
  service_model?: string;
}
// Who: the platform team defines the tier schedule; the community admin posts the offer. Vendor users
// can't propose offers or tiers in v1 (vendor deals are negotiated before homeowners sign up).
// Shape: ranges are contiguous with no gaps or overlaps (next.min = prev.max + 1), the first tier
// starts at 0, and only the last tier may be open-ended. Validated when the schedule is saved.
// Immutability: the schedule is editable only while the offer is "draft". Once the offer opens, its
// tiers never change; the tier engine relies on this. To change terms, withdraw the offer and post a
// new one. Replacing a draft schedule soft-deletes the old rows (partial unique on
// (offer_id, position) WHERE deleted_at IS NULL), so draft history stays in line with the
// soft-delete convention.

// ---------- Commitments ----------

interface Commitment {
  id: Id;
  community_id: Id;
  offer_id: Id;
  household_id: Id;         // at most one ACTIVE commitment per household per offer (partial unique, see below)
  created_by_membership_id: Id;
  kind: "soft" | "hard";
  target_tier_id?: Id;      // soft: "in if we hit this tier"
  status: "open" | "locked" | "canceled" | "withdrawn";
  start_date?: string;      // hard: optional later start
  existing_contract_check_id: Id;
  locked_at?: Ts;
  created_at: Ts;
  updated_at: Ts;
}
// Counts toward tier iff status = "locked". Soft stays "open" until locked or the offer closes/withdraws.
// Active statuses: "open", "locked". Terminal statuses: "canceled", "withdrawn" (no transitions out).
// Partial unique index: UNIQUE (offer_id, household_id) WHERE status IN ('open','locked').
// A household whose commitment is canceled or withdrawn may commit to the same offer again
// (decided by Johnny Ramondino, 2027-01-01). The new commitment is a new row with its own
// existing-contract check; terminal rows stay as history.

interface ExistingContractCheck {
  id: Id;
  community_id: Id;
  offer_id: Id;
  household_id: Id;
  method: "upload" | "questionnaire";
  upload_r2_key?: string;   // private bucket
  upload_sha256?: string;
  answers?: Record<string, unknown>;
  has_existing_contract?: boolean;
  existing_contract_end_date?: string; // used to warn about overlap / paying twice
  created_at: Ts;
}

// ---------- Contracts and signatures ----------

interface ContractTemplate {
  id: Id;
  category_id?: Id;
  vendor_id?: Id;
  version: number;
  body_r2_key: string;
  sha256: string;
  legal_review_status: "not_reviewed" | "reviewed"; // real contracts need review
}

interface Contract {
  id: Id;
  community_id: Id;
  commitment_id: Id;
  homeowner_membership_id: Id;
  vendor_id: Id;
  offer_id: Id;
  tier_schedule_offer_id: Id; // binds to the offer's tier schedule, not a fixed price
  template_id: Id;
  template_version: number;
  pdf_r2_key: string;       // rendered, immutable PDF in private bucket
  sha256: string;           // hash of rendered PDF
  status: "draft" | "awaiting_signature" | "signed" | "void" | "ended";
  created_at: Ts;
}

interface SignatureRecord {
  id: Id;                   // immutable: insert only, no update/delete
  contract_id: Id;
  signer_role: "homeowner" | "vendor";
  signer_user_id: Id;
  signer_email: string;     // identity at signing time (magic-link verified)
  consent_text_version: string;
  consent_checked_at: Ts;   // explicit consent checkbox
  contract_sha256: string;  // must equal Contract.sha256
  signed_at: Ts;
  ip: string;
  user_agent: string;
  provider: "in_house" | "dropbox_sign";
  provider_ref?: string;
}

// ---------- Tier history and cancellations ----------

interface TierSnapshot {
  id: Id;
  community_id: Id;
  offer_id: Id;
  tier_id: Id;
  locked_household_count: number;
  reason: "commitment_locked" | "commitment_canceled" | "offer_withdrawn" | "manual";
  caused_by_commitment_id?: Id;
  effective_from: Ts;       // when this tier starts applying
  created_at: Ts;
}

interface Cancellation {
  id: Id;
  community_id: Id;
  commitment_id: Id;
  requested_by_membership_id: Id;
  effective_date: string;
  impact_summary: {
    homeowner_effect: string;
    group_count_before: number;
    group_count_after: number;
    tier_before_id: Id;
    tier_after_id: Id;
    price_before_cents: number;
    price_after_cents: number;
    price_changes_from: string; // next service date
    service_gap?: string;
  };
  acknowledgement_required: boolean; // simple notice vs required acknowledgement
  acknowledged_at?: Ts;
  confirmed_at?: Ts;
  status: "previewed" | "confirmed" | "effective" | "withdrawn";
}

// ---------- Payments (pilot: record only) ----------

interface PaymentRecord {
  id: Id;
  community_id: Id;
  contract_id: Id;
  period_start: string;
  period_end?: string;
  amount_cents: number;
  tier_snapshot_id: Id;     // tier that priced this period
  method_note?: string;     // off-platform method, free text, no card data
  recorded_by_user_id: Id;  // vendor or admin
  recorded_at: Ts;
  homeowner_confirmed_at?: Ts;
  source: "manual_offplatform" | "stripe"; // "stripe" unused while flag off
  stripe_ref?: string;
}

// ---------- Community and communication ----------

interface Announcement {
  id: Id;
  community_id: Id;
  author_membership_id: Id; // admin
  title: string;
  body: string;
  published_at: Ts;
}

interface OfferDiscussionPost {
  id: Id;
  community_id: Id;
  offer_id: Id;             // level one: tied to a specific offer
  author_membership_id: Id;
  body: string;             // praise and savings
  status: "visible" | "hidden";
  created_at: Ts;
}
// The neighborhood feed is a query over OfferDiscussionPost + Announcement for one community.

interface Notification {
  id: Id;
  community_id?: Id;
  recipient_user_id: Id;
  event: NotificationEvent;
  payload: Record<string, unknown>;
  channel: "in_app" | "email";
  read_at?: Ts;
  email_status?: "queued" | "sent" | "failed";
  created_at: Ts;
}

interface AuditLog {
  id: Id;                   // append only
  actor_user_id?: Id;
  community_id?: Id;
  action: string;           // e.g. "membership.approve", "file.download", "contract.sign"
  resource_type: string;
  resource_id: Id;
  metadata?: Record<string, unknown>; // no file contents, no secrets
  ip?: string;
  created_at: Ts;
}
```

### Relationships

- `Community` 1—N `Household`, `Membership`, `ResidentRecord`, `Offer`, `Announcement`.
- `User` 1—N `Membership`; `Membership` N—1 `Household`.
- `Vendor` N—N `Community` through `VendorCommunityApproval`.
- `Offer` N—1 `Community`, `Category`, `Vendor`; 1—N `Tier`, `Commitment`, `TierSnapshot`, `OfferDiscussionPost`.
- `Commitment` 1—1 `ExistingContractCheck`; 1—0..1 `Contract`; 1—N `Cancellation`.
- `Contract` 1—N `SignatureRecord`, `PaymentRecord`.
- `PaymentRecord` N—1 `TierSnapshot`.

### State rules

- Commitment: `open` (soft only) → `locked` (hard on create, or soft after lock-in) → `canceled`. `open` → `withdrawn` when the homeowner drops a soft commitment or the offer is withdrawn. `canceled` and `withdrawn` are terminal. Re-committing after either creates a new row; it never reopens the old one.
- Offer: `draft` → `open` → `closed` | `withdrawn`. Tier schedule is frozen from `open` onward.
- Contract: `draft` → `awaiting_signature` → `signed` → `ended`; any pre-signed state → `void`.

---

## 2. Hardest tradeoff: the price floats with the tier

A contract binds the homeowner to the **offer's tier schedule**, not to a fixed price. The scope says that when a cancellation drops the group below its tier, the subscription continues and the new price applies from the next service.

Rules:

1. **Tier count** = number of `Commitment` rows for the offer with `status = "locked"`. At most one active row per household, enforced by the partial unique index on `(offer_id, household_id)` over `open` and `locked`. Terminal rows (`canceled`, `withdrawn`) never count, so a household that cancels and re-commits is counted once.
2. **Soft commitments never count** until they are locked.
3. **Every change** to the locked count that changes the tier writes a `TierSnapshot` (`locked_household_count`, `tier_id`, `effective_from`).
4. **Each service period is priced by the tier in effect at the period start.** A cancellation that drops the group below a tier changes the price from the next service, not retroactively. `PaymentRecord.tier_snapshot_id` records which tier priced each period.
5. **Recount is atomic.** Lock, cancel, and withdraw run as one D1 `batch()`, which D1 executes as a transaction: update the commitment, recount locked rows, insert a snapshot if the tier changed, insert notification rows. D1 is single-threaded per database, so batches on one offer serialize and two concurrent locks cannot both read a stale count.
6. **Cancellation preview** computes `impact_summary` without writing: count after, tier after, price after, next service date.

Alternative considered: **fixed price locked at signing.** Simpler contracts and no surprise price rises. Rejected because the scope says the new price applies from the next service after a drop below tier. A fixed price would contradict that.

Open points (assumption, pending scope-interrogator):

- Whether a locked hard commitment with a future `start_date` counts toward the tier before its start date. Default: it counts from lock.
- Whether a price can also go **up** only on cancellation, or on any drop (for example admin removal). Default: any change in locked count recomputes the tier.
- How "next service" is defined for one-time services and projects. Default: one-time offers lock their tier at a closing date set on the offer.
- Tier boundary overlap in the lawn example (0–15 and 15–30). Default: ranges are inclusive and must not overlap; tiers are validated on save. Overlap is checked in the offers module when a tier is saved, not by a schema constraint.
- Whether the vendor must countersign. Default: vendor accepts by agreeing to the offer terms when the offer is posted; `SignatureRecord.signer_role` supports a vendor signature if required.

---

## 3. System overview

One TypeScript app. React Router v7 (framework mode, SSR) runs as a single Cloudflare Worker. The Worker serves pages, form actions, and file access. D1 holds relational data. R2 holds private files.

```mermaid
flowchart LR
  B[Browser] --> W[Cloudflare Worker: React Router v7 SSR]
  W --> AUTH[Better Auth: magic links, sessions]
  W --> POL[authorize policy module]
  POL --> REPO[Scoped repositories]
  REPO --> D1[(D1 per environment)]
  W --> R2[(Private R2 per environment)]
  W --> MAIL[Mailer: Cloudflare Email Sending / Resend fallback]
  W --> SIG[SignatureProvider: in-house]
  W -. flag off .-> PAY[PaymentsProvider: Stripe Connect]
```

### Module boundaries

| Layer | Modules | Responsibility |
| --- | --- | --- |
| Routes | `routes/*` (pages, actions, resource routes for files) | Parse input with Zod, load session, call one domain function, render |
| Domain | `enrollment` | Invite links, address lookup, auto-match, admin approval, admin changes, concerns |
| Domain | `vendors` | Applications, platform review, community approval |
| Domain | `offers` / `tiers` | Categories, offers, tier schedules, posting, withdrawal |
| Domain | `commitments` | Soft/hard commitments, existing-contract check, lock-in, tier engine, cancellations |
| Domain | `contracts` / `signing` | Template render, PDF hash, signature record |
| Domain | `payments` | Manual payment records, homeowner confirmation, Stripe capability behind flag |
| Domain | `notifications` | Event fan-out to in-app and email |
| Domain | `community` | Announcements, level-one offer discussion |
| Cross-cutting | `authz` | `authorize(actor, action, resource)` |
| Cross-cutting | `audit` | Append-only audit log |
| Adapters | `storage` | R2 put/get, short-lived signed or proxied access |
| Adapters | `mailer` | `Mailer` interface |
| Adapters | `signature` | `SignatureProvider` interface |
| Adapters | `payments` | `PaymentsProvider` interface |

Rule: routes never query D1 directly. All reads and writes go through repository functions that take a `community_id` scope and call `authorize` first.

---

## 4. Stack and hosting

| Choice | Pick | Why |
| --- | --- | --- |
| Language | TypeScript | One language across UI, server, schema, validation |
| Framework | React Router v7, framework mode, SSR | Loaders/actions fit form-heavy workflows; runs on Workers |
| Runtime | Cloudflare Workers | Free `workers.dev` preview first; matches playbook topology |
| ORM | Drizzle ORM | Typed schema, SQL migrations, works on D1 and Postgres |
| Validation | Zod at every boundary | Reject bad input before domain logic |
| Tests | Vitest (+ Workers test pool) | Unit tests for tier engine and policy module |

---

## 5. Database

Cloudflare D1, one database per environment (`dev`, `demo`, `prod`).

- D1 limits (Cloudflare docs, checked 2027-01-01): 10 GB per database on Workers Paid, 500 MB on Free; each database is single-threaded and runs queries one at a time. Fine for a pilot of 2–5 neighborhoods.
- `db.batch()` is transactional and counts as one query against per-invocation limits.
- Drizzle keeps a Postgres migration path (for example a Postgres-compatible hosted DB) if the pilot outgrows D1 or needs heavier concurrency.
- Migrations are checked in. Seed scripts create dummy data only.

---

## 6. Files (R2)

Private R2 bucket per environment: signed contract PDFs, uploaded existing contracts, resident-record import CSVs.

- No public bucket access, no public `r2.dev` URL.
- Access only through a Worker resource route that checks the session, calls `authorize`, streams the object (or issues a short-lived signed URL), and writes an `AuditLog` row.
- Keys are prefixed by `community_id/` and never guessable from user input alone.
- Upload limits: PDF only for contracts, size cap (default 10 MB, assumption), content-type checked server-side.

---

## 7. E-signature

In-house click-to-sign with an ESIGN/UETA-style audit trail:

1. Render the contract PDF from the template plus offer tier schedule; store in R2; compute SHA-256.
2. Signer views the PDF, checks an explicit consent box (consent to electronic records and signature).
3. On submit, insert an immutable `SignatureRecord`: contract SHA-256, consent text version, signer identity (magic-link verified email), timestamp, IP, user agent.
4. Contract status → `signed`; both parties can download it through the authorized route.

A paid provider (for example Dropbox Sign) sits behind `SignatureProvider` and is deferred. **Lawyer review before real contracts** (scope: security review before real homeowners sign contracts or pay; legal questions not verified). Legal sufficiency of in-house signing is **not verified**.

---

## 8. Authentication

- Passwordless email magic links via Better Auth; sessions stored in D1.
- Magic link tokens single-use, short expiry (default 15 minutes, assumption).
- Email via Cloudflare Email Sending through the Workers binding; Resend as fallback behind the `Mailer` interface.
- Constraint found (Cloudflare Email Service docs, checked 2027-01-01): Email Sending is **Beta**; on the Workers **Free** plan it sends only to verified destination addresses. Sending magic links to real homeowners needs Workers Paid or the Resend fallback. Demo and dev can use verified addresses only.

---

## 9. Authorization

- Every tenant row carries `community_id`.
- One policy module: `authorize(actor, action, resource)` returns allow/deny. Deny by default.
- Roles:
  - `Membership.role = homeowner` (approved only) — own household's commitments, contracts, payments; community offers, announcements, discussion.
  - `Membership.role = admin` — approve pending homeowners, approve vendors for the community, post offers and announcements, record payments.
  - `VendorCommunityApproval` — vendor sees its own offers, commitments counts, contracts with its homeowners, and records payments, only in communities where approved.
  - `User.platform_role = platform_team` — global: communities, admins, vendor and category review, tiers, resident imports.
- Pending or rejected memberships see nothing beyond their own status.
- Every file download and every admin decision writes `AuditLog`.

---

## 10. Environments

| Env | URL | Data | D1 | R2 |
| --- | --- | --- | --- | --- |
| `dev` | `workers.dev` preview | seeded dummy | own | own |
| `demo` | `workers.dev` | seeded dummy data + sample contracts; reset script | own | own |
| `prod` (pilot) | `workers.dev` until Johnny approves a domain | real data | own | own |
| `staging` | optional, later | dummy | own | own |

- Demo and pilot data never share a database or bucket.
- Start on free `workers.dev` URLs. Dedicated domain swap only on Johnny's go-ahead.
- Demo reset script wipes and reseeds only the `demo` D1 and R2; it refuses to run against `prod` bindings.
- Wrangler environments (`env.dev`, `env.demo`, `env.prod`) bind separate resources.

---

## 11. Payments

- Pilot: payments happen off-platform. The platform records that a payment was made: `PaymentRecord`, manual entry by vendor or admin, homeowner confirmation.
- Stripe is a capability only. Design: Stripe Connect **Standard** accounts per vendor, **direct charges** on the vendor's account, Stripe-hosted **Checkout** or **Payment Links**. Funds never touch the platform.
- Behind feature flag `PAYMENTS_STRIPE_ENABLED`, off until a lawyer reviews the payments setup.
- Fees configurable per offer and per scenario (`Offer.fee_config`).
- No card data is stored.

---

## 12. Notifications

Email plus in-app notification center in v1. SMS deferred pending consent (TCPA) review; scope lists consent for calls and texts as a legal question (not verified). Which notifications and channels is an open scope item; the list below is the **assumption, pending scope-interrogator**.

| Event | Recipients |
| --- | --- |
| `membership.pending` | community admin |
| `membership.approved` / `membership.rejected` | homeowner |
| `admin.changed` | all approved members of the community |
| `admin.concern_raised` | platform team |
| `vendor.application_reviewed` | vendor |
| `vendor.community_approval` | vendor, community admin |
| `offer.posted` | approved members of the community |
| `offer.tier_reached` | soft-committed homeowners targeting that tier (reminder to lock in) |
| `offer.withdrawn` | soft and hard committed homeowners, vendor |
| `commitment.locked` | homeowner, vendor |
| `contract.ready_to_sign` / `contract.signed` | homeowner, vendor |
| `cancellation.preview` (impact) | canceling homeowner |
| `cancellation.below_tier` | remaining locked members, vendor |
| `payment.recorded` | homeowner (asks for confirmation) |
| `announcement.posted` | approved members |

Delivery: domain writes `Notification` rows in the same batch as the change; email send happens after commit and records `email_status`.

---

## 13. Resident records

- Imported by the platform team as CSV into the private R2 bucket, then normalized into `ResidentRecord` (name, address, email).
- Auto-approval matches normalized name + address + email against `ResidentRecord` in the same community. Any mismatch → `pending` for admin approval.
- `ResidentImport.consent_status` defaults to `not_verified`. Georgia limits commercial use of a nonprofit HOA's member list without board consent (O.C.G.A. 14-3-1605, as noted in scope; legal reading not verified).
- Never committed to the repo. Demo uses synthetic resident records only.
- Address lookup enrollment (confirmed by scope-interrogator, 2027-01-01): lookup shows matching communities by address but still requires the same resident-record match, or admin approval when there is no match.

---

## 14. Request and data flows

### Enrollment

```mermaid
sequenceDiagram
  participant H as Homeowner
  participant W as Worker
  participant D as D1
  participant A as Admin
  H->>W: Open invite link or address lookup, request magic link
  W->>H: Magic link email
  H->>W: Follow link, agree to financial implications
  W->>D: Match normalized name + address + email to ResidentRecord
  alt match
    W->>D: Membership approved (auto_match)
  else no match
    W->>D: Membership pending
    W->>A: Notify admin
    A->>W: Approve or reject
    W->>D: Membership decided (admin)
  end
  W->>H: Show admin name and contact
```

### Commitment and tier recount

```mermaid
sequenceDiagram
  participant H as Homeowner
  participant W as Worker
  participant D as D1
  H->>W: Existing-contract check (upload or questionnaire)
  W->>D: Store ExistingContractCheck (upload to R2)
  H->>W: Commit soft or hard
  W->>D: batch: insert/lock Commitment, recount locked, insert TierSnapshot if tier changed, insert Notifications
  D-->>W: New count and tier
  W->>H: Current tier and price
  Note over W,D: Soft stays open; on tier reached, reminder to lock in
```

### Cancellation

```mermaid
sequenceDiagram
  participant H as Homeowner
  participant W as Worker
  participant D as D1
  H->>W: Request cancel
  W->>D: Compute impact preview (no write)
  W->>H: Effective date, effect on me and group, service gap
  H->>W: Confirm (acknowledge if required)
  W->>D: batch: cancel Commitment, recount, TierSnapshot if tier dropped, Notifications
  W-->>H: Confirmed
  Note over D: If tier dropped, remaining members and vendor notified; new price from next service
```

### Contract signing and file access

```mermaid
sequenceDiagram
  participant H as Homeowner
  participant W as Worker
  participant R as R2 private
  participant D as D1
  W->>R: Store rendered contract PDF
  W->>D: Contract (sha256, pdf_r2_key)
  H->>W: GET contract file
  W->>D: authorize + AuditLog
  W->>R: Read object
  W->>H: Stream PDF
  H->>W: Consent checkbox + sign
  W->>D: Insert immutable SignatureRecord; Contract signed
```

---

## 15. Security boundaries

- **Authz:** deny by default; all data access through scoped repositories and `authorize`. Cross-community access tests are required before pilot.
- **PII:** names, addresses, emails, uploaded contracts, resident records. Never logged, never in the repo, never in demo data. Logs carry IDs only.
- **R2:** private buckets; access only via authorized Worker routes; downloads audited.
- **Headers:** CSP (self only, no inline scripts where avoidable), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `frame-ancestors 'none'`, HSTS on HTTPS.
- **Rate limiting:** magic-link requests limited per email and per IP; generic responses so the endpoint does not reveal whether an email exists.
- **CSRF:** same-site session cookies plus origin checks on actions.
- **Audit log:** append-only for approvals, admin changes, signatures, file access, payment records, imports.
- **Secrets:** only in Wrangler secrets per environment. None in files, docs, or messages.
- **Repo:** seeded dummy data only.
- **Gate:** independent security review of access controls, contract storage, and billing before real homeowners sign contracts or pay (scope). Lawyer review before real contracts and before payments go live.

---

## 16. Tradeoffs

| Area | Choice | Alternatives considered | Why this one |
| --- | --- | --- | --- |
| Pricing | Contract binds to tier schedule; price per period from tier at period start | Fixed price locked at signing | Scope: new price applies from next service |
| Framework | React Router v7 SSR on Workers | Next.js on Workers (vinext/OpenNext), Remix SPA | First-class Workers support, simple loaders/actions; Next.js adapter maturity not verified |
| Database | D1 per environment | Postgres (Neon/Supabase), Durable Objects | Free/low cost, same platform; Drizzle keeps Postgres path. D1 single-writer and 10 GB cap acceptable for pilot |
| Tier consistency | Recount inside D1 batch | Durable Object per offer as serializer | D1 is single-threaded per DB; batch is enough at pilot scale |
| Files | Private R2 via Worker | Public bucket, KV | Contracts and resident data must never be public |
| E-signature | In-house click-to-sign + audit trail | Dropbox Sign / DocuSign | No paid service for demo; provider kept behind interface. Legal sufficiency not verified |
| Auth | Magic links (Better Auth) | Passwords, OAuth social login | No passwords to store; email already needed for notifications |
| Email | Cloudflare Email Sending, Resend fallback | Resend only, Postmark | Same platform; Free plan limits real recipients, so fallback or Paid plan needed for pilot |
| Authorization | `community_id` + single policy module | Per-route checks, DB row-level security | One place to review; D1 has no RLS |
| Payments | Record off-platform; Stripe Connect direct charges behind flag | Platform-held funds, destination charges | Scope: funds never on platform; lawyer review first |
| Notifications | Email + in-app | SMS | SMS consent (TCPA) not reviewed |
| Resident matching | Normalized name + address + email | Address only, email only | Scope: auto-approve on name, address and email match |

---

## 17. Irreversible decisions

Status: **Confirmed by Johnny Ramondino on 2027-01-01.**

1. Stack: TypeScript, React Router v7 SSR on Cloudflare Workers, Drizzle, Zod, Vitest.
2. Database: Cloudflare D1, one per environment, Drizzle Postgres migration path kept.
3. Files: private R2 bucket per environment, Worker-only access.
4. E-signature: in-house click-to-sign with audit trail; paid provider deferred behind `SignatureProvider`; lawyer review before real contracts.
5. Auth: Better Auth magic links, sessions in D1; Cloudflare Email Sending with Resend fallback. Note: real recipients need Workers Paid or Resend (possible cost).
6. Authorization: `community_id` on tenant rows, single `authorize` module, scoped repositories.
7. Environments: `dev`, `demo`, `prod`/pilot on `workers.dev`; domain swap only on Johnny's go-ahead.
8. Payments: manual `PaymentRecord` in pilot; Stripe Connect Standard + direct charges behind flag, off until lawyer review.
9. Notifications: email + in-app only; SMS deferred.
10. Resident records: platform-team CSV import to private R2 + match table; consent not verified.
11. Data model: household-level commitments, contract bound to tier schedule (section 2).

---

## 18. Open items and assumptions

Carried from scope:

- How a community first forms and reaches its first tier.
- Which notifications go out and on which channels.
- The budget, once the Invoke engagement is decided.
- Which categories and neighborhoods are in the pilot.
- Resident-record source and consent for auto-approval (not verified).
- Legal questions (not verified): Georgia Buying Services Act, consent for calls and texts, money transmission, pricing coordination among vendors, other states.

Assumptions, pending scope-interrogator:

- Commitments are per household; a `Household` groups members at one normalized address.
- A future `start_date` on a locked hard commitment still counts toward the tier.
- Soft commitment targets a specific tier (`target_tier_id`).
- One-time offers lock their tier at an offer closing date.
- Vendor is bound by posted offer terms; vendor countersignature optional.
- Existing-contract check is required the first time a homeowner commits to an offer in either mode, soft or hard (confirmed by scope-interrogator, 2027-01-01: scope says it runs for every offer a homeowner is interested in).
- Address lookup still requires a resident-record match or admin approval (confirmed by scope-interrogator, 2027-01-01).
- Cancellation notice mode (simple vs acknowledgement) is configured per category/offer until legal guidance exists.
- Upload size cap 10 MB; magic link expiry 15 minutes.

---

## 19. Build order for build-bot

1. Scaffold React Router v7 on Workers; Drizzle schema for all entities; migrations; seed script; `dev` and `demo` environments with separate D1/R2.
2. Auth (magic links, sessions) + communities + households + memberships + resident import and auto-match + admin approval + admin change/concern.
3. Vendors + applications + reviews + community approvals + categories + offers/tiers.
4. Commitments (soft/hard) + existing-contract check + tier engine with atomic recount and `TierSnapshot`.
5. Contracts + in-house signing + private R2 access routes.
6. Cancellations with impact preview + notifications (in-app + email).
7. Payment records + homeowner confirmation + Stripe capability behind flag (off).
8. Announcements + level-one offer discussion + neighborhood feed view.

Each step lands by PR and is verified on the `dev` or `demo` preview URL before the next.
