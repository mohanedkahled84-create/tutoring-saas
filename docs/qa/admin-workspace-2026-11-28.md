# Centerly administrator workspace — 9.99.16

The independent administrator workspace starts at `/admin`. Its nine sections have direct links: overview, inbox, customers, payments, marketing, offers, support, templates, and delivery logs. Existing staff and student interfaces retain their own shells. Server endpoints retain administrator authorization.

## Working journeys

- Customer search, subscription-state filters, renewals within seven days, onboarding follow-up, customer profiles, archive/restore, and CSV export. Commercial subscriptions open the reviewed-payment workflow; the obsolete legacy tier override is not applied to Basic/Pro/Max commercial accounts.
- Revenue cards use approved payment proofs and Cairo calendar months. Details expose the receipts behind the total. Collections are not labelled net profit or represented as projected MRR.
- Inbox groups recorded messages by full normalized phone **and tenant**, keeps chronological incoming/outgoing messages, shows recorded delivery states, searches, filters, and keeps per-thread drafts in memory. Mobile switches between list and thread. Reply opens WhatsApp on the administrator's device; it does not send from the platform account or claim an external reply was delivered.
- Native CRM supports adding leads, source labels, stage changes, notes, follow-up times, due follow-ups, and CSV export. Repeating a creation request uses its original UUID. Write failures preserve form values. HTTP endpoints and database grants restrict CRM access to the server's administrator workflow.
- Legacy Airtable remains an explicit alternate source. A read-only production check returned HTTP 429. The native CRM operates independently; old leads were not silently migrated or counted as zero converted customers.
- Marketing offers use the existing coupon API. Campaign links add UTM tags; no paid-ad integration, spend analytics, or automatic marketing send is claimed.
- Support tickets and replies, Utility-template review and explicit activation, payment-proof review, and delivery records use their existing protected APIs.

## Verification

- Browser checks: nine real workspace routes in Arabic and English, five widths (320, 390, 768, 1440, 1920), on Chrome and WebKit. Checks include CRM creation, save/error recovery, switching away from a failing legacy source, customer filters, commercial payment navigation, campaign URL validation, tenant-separated conversations, drafts, mobile navigation, and the ordinary teacher shell.
- Separate real startup check: anonymous administrator deep links retain the login destination; an authenticated administrator opens `/admin/inbox` in both engines.
- Local regression suite: 704 passed, zero failures. Backend TypeScript build and generated student/parent entry consistency checks passed.
- CRM migration was applied to staging first. Insert/update assertions ran inside a rolled-back transaction. RLS is enabled; anonymous and authenticated database roles have no direct CRM privileges; the server role can write. The same additive migration was applied to production, with zero lead records seeded.
- All automated browser/API writes used fixtures. No WhatsApp messages, financial approvals, or marketing messages were sent by these tests.

Physical phones, live ad attribution, legacy-source quota recovery, and sending through the official platform WhatsApp number are not established by browser emulation.

## 9.99.17 — staff-session entry correction

Administrator links verify the current server profile before consulting the saved staff route. An open teacher/center session stays at the administrator URL and sees an explicit account-choice screen. Choosing administrator sign-in preserves the existing token until a successful sign-in replaces it; entering another non-admin account returns to the gate. Ordinary staff links still use the staff flow. The startup regression now covers an owner account with `homework` saved, wrong-account sign-in, and correct administrator sign-in in Chrome and WebKit.
