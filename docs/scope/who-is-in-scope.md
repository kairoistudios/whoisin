# Who Is In: confirmed scope (v1)

Repo: kairoistudios/whoisin

Status: confirmed by Johnny Ramondino on 2027-01-01 (voice call). Owner: scope-interrogator.
Source: scoping calls on 2026-12-29, 2026-12-30 and 2027-01-01.

## Summary

Who Is In is a group-buying platform for homeowners. It lets neighbors pool their buying power as a community to get discounts or better service on home services. It is national in intent.

Version one has two stages:

1. **Demo:** the full platform running on dummy data and sample contracts, for demos.
2. **Pilot:** one or two service categories in two to five neighborhoods.

## Users

- **Homeowner:** joins a community, sees offers, signs up for services, and signs contracts with providers.
- **Vendor (provider):** applies to be listed, is approved, and delivers the service under its contract with the homeowner.
- **Community administrator:** the community's point of contact. Posts offers and announcements, approves homeowners who don't auto-match, and approves vendors for the community. In v1, administrators are created manually by the platform team.
- **Platform team:** reviews vendors and categories, defines offer tiers, sets up communities, and runs operations.

## Workflows

### Homeowner enrollment
- Homeowners join through the administrator's invite link, which includes agreement to the financial implications, or by looking up their address.
- They're auto-approved when their name, address and email match the resident records. Otherwise the administrator approves them manually.
- A new community is requested and set up manually in v1.
- At sign-up, homeowners see who their administrator is and how to contact them. They can raise a concern about the administrator with the platform, and they're notified when the administrator changes.

### Vendor intake
- Vendors join through an invite link if they're pre-approved. Otherwise they submit a request listing their services and service area.
- There are two gates: human review by the platform team for every vendor and every new category, then approval by each community.

### Offers and tiers
- Categories are configurable. They include recurring and one-time services, and at least a demo of non-home subscriptions. Whether something is a service or a project is also configurable.
- The platform defines tiered contract options for each category. As enrollment grows, the price, service level, duration and even the service model can improve. The administrator posts the offer.
- The illustrative lawn care example uses tiers of 0–15, 15–30 (30–40% off) and higher homes. These are examples, not final terms.
- Vendor deals are negotiated before homeowners sign up.

### Commitments
Each offer supports soft commitments, hard commitments, or both:
- **Hard ("in at any tier"):** the homeowner commits now, with an optional later start date.
- **Soft ("in if we hit this tier"):** not binding. It stays open as long as the offer does. When the tier is reached, the homeowner gets a reminder and can lock in. They're also notified if the offer is withdrawn.
- **Existing-contract check:** for every offer a homeowner is interested in, they either upload their current contract or answer questions, so they don't end up paying twice.

### Cancellations
- Before canceling, the homeowner sees the effective date, the effect on them and on the group, and any gap in service.
- If a cancellation drops the group below its tier, the remaining members and the provider are notified. The subscription continues, and the new price applies from the next service.
- The platform supports both a simple notice and a required acknowledgement, depending on what the law requires.

### Contracting
- Contracts are directly between the homeowner and the provider. They're signed and stored on the platform.
- The platform starts with minimum liability. It facilitates and stays out of service complaints. Platform-held contracts for some categories may come later.

### Payments (pilot)
- In the pilot, payments happen outside the platform. The platform records that a payment was made.
- Stripe is integrated as a capability only, with no enforcement in the pilot. The target design is Stripe Connect direct charges on each vendor's own account, with Stripe-hosted Checkout or Payment Links, so funds never sit on the platform.
- Fees are configurable per offer and per scenario.
- A lawyer reviews the payments setup before payments go live.

### Community and communication
- Administrators post announcements.
- **Near term (level one):** praise and savings discussion tied to a specific offer.
- **Later (level two):** an open community feed. It is not in the pilot.
- There is one community feed across all offers in a neighborhood.

## Constraints

- **Target date:** February 15, 2027.
- **Budget:** not set yet. It depends on a possible free Invoke deployment engagement. An independent security review, estimated at $1,600–$4,000, could be covered another way.
- **Security review** of access controls, contract storage and billing before real homeowners sign contracts or pay.
- **Public repo:** no secrets, credentials or real homeowner data, including uploaded contracts and resident records.
- **Resident records:** the source of resident data and consent for auto-approval are not verified. Georgia limits commercial use of a nonprofit HOA's member list without board consent (O.C.G.A. 14-3-1605).
- **Legal questions for a lawyer (not verified):** whether the Georgia Buying Services Act applies, consent for calls and texts, money transmission if payments ever run through the platform, pricing coordination among vendors, and rules in other states.

## Non-goals (v1)

- Vendor bidding or auctions, and bid sourcing run by the platform.
- Processing or holding payments in the pilot.
- The platform taking responsibility for service complaints or acting as a call center.
- An open community feed (level two).
- Native mobile apps (not discussed; assumed web).

## Success criteria

- Homeowners enroll and get real value, whether discounts or better service.
- Vendors sign up and signal that they want more.
- The concept works in the pilot neighborhoods, and the business model proves out.
- There are no numeric targets yet.

## Open items

- How a community first forms and reaches its first tier.
- Which notifications go out and on which channels.
- The budget, once the Invoke engagement is decided.
- Which categories and neighborhoods are in the pilot.
