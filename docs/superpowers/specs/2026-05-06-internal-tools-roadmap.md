# Internal tools used by big companies — what IGLP should consider next

**Date:** 2026-05-06
**Author:** Research agent (for Rathnavel)
**Audience:** IGLP founder + future internal tooling owner
**Scope:** Internal tools only — not customer-facing product features

---

## TL;DR

IGLP already covers the "communication + work execution" core (auth, tasks, expenses, research, files, chat, transactional email). The next pragmatic frontier for a 10-person Indian startup is **trust, memory, and onboarding**: an audit log, an announcements/broadcast page, leave tracking, an onboarding checklist, an internal wiki, and a company calendar. Buy SaaS for things where the bar is high and the cost is low (1Password, Sentry, GitHub, Linear if you ever outgrow your tasks tool). Build into the workspace anything that wants tight integration with your auth + Supabase RLS.

---

## 1. What big companies actually run internally

Big tech companies tend to build dense, integrated internal tooling because the marginal cost of custom code is low at their scale. The pattern that matters for IGLP is *which categories exist*, not *how big each one is*. Below is a categorized catalog with: **what big companies use → OSS / cheap equivalent → Build-into-IGLP or Buy SaaS**.

### People & HR

| Tool                          | Big-co reference                               | Cheap / OSS equivalent          | Build vs Buy           |
| ----------------------------- | ---------------------------------------------- | ------------------------------- | ---------------------- |
| Onboarding checklist          | Stripe "Trailhead" docs, Meta bootcamp         | Notion template, custom         | **Build** (auth-aware) |
| Leave / PTO tracker           | Workday, BambooHR                              | Vacation Tracker, Lago HR       | **Build** small        |
| Payroll                       | Workday, ADP                                   | RazorpayX Payroll, Zoho Payroll | **Buy** (India-tax)    |
| Performance review / 1:1      | Lattice, Culture Amp                           | Small Improvements, custom      | **Build** later        |
| Org chart / directory         | Google Moma                                    | Custom on Supabase              | **Build**              |
| Public holiday + company cal. | Google Calendar internal                       | Cal.com, Supabase + ICS         | **Build**              |

### Engineering productivity

| Tool                  | Big-co reference                  | Cheap / OSS equivalent              | Build vs Buy        |
| --------------------- | --------------------------------- | ----------------------------------- | ------------------- |
| Code review           | Meta Phabricator, Google Mondrian | GitHub PRs                          | **Buy** (GitHub)    |
| CI/CD                 | Meta Sandcastle, Google Forge     | GitHub Actions, Vercel              | **Buy**             |
| Error tracking        | Meta Scuba                        | Sentry, Highlight                   | **Buy** (Sentry)    |
| Observability         | Google Dapper, Meta ODS           | Grafana Cloud, Axiom, Logtail       | **Buy**             |
| Feature flags         | Meta Gatekeeper                   | PostHog flags, Unleash, GrowthBook  | **Build small**     |
| Incident response     | Stripe internal IRT               | incident.io, FireHydrant, Statuspal | **Buy** at scale    |
| On-call rotations     | Google internal                   | PagerDuty, Better Stack             | **Buy**             |

### Knowledge & docs

| Tool                | Big-co reference        | Cheap / OSS equivalent          | Build vs Buy           |
| ------------------- | ----------------------- | ------------------------------- | ---------------------- |
| Company wiki        | Shopify "Vault" (docs)  | Notion, Outline, BookStack      | **Build** lite or Buy  |
| ADRs (decisions)    | Most big-co eng teams   | Markdown in repo, adr-tools     | **Build** (markdown)   |
| Runbooks            | Google SRE handbook     | Notion, GitHub wiki             | **Build** in wiki      |
| Engineering blog    | All of them             | Static site                     | **Build** later        |
| Search across docs  | Google Moma             | Algolia, Typesense              | **Build** v2           |

### Customer / operations

| Tool             | Big-co reference        | Cheap / OSS equivalent             | Build vs Buy           |
| ---------------- | ----------------------- | ---------------------------------- | ---------------------- |
| CRM              | Stripe Salesforce-ish   | Attio, HubSpot Free, Folk          | **Buy**                |
| Support inbox    | Front, Zendesk          | Plain, Help Scout, HelpKit         | **Buy** when ≥1 CS hire |
| Status page      | Atlassian Statuspage    | status.io, openstatus.dev (OSS)    | **Build internal**     |
| Customer health  | Gainsight               | Custom dashboard                   | **Skip** (too early)   |
| Sales playbook   | Notion / Confluence     | Wiki page                          | **Build** in wiki      |

### Compliance & security

| Tool                | Big-co reference                | Cheap / OSS equivalent          | Build vs Buy           |
| ------------------- | ------------------------------- | ------------------------------- | ---------------------- |
| SSO / SCIM          | Okta, Google Workspace          | WorkOS, Supabase Auth + Google  | **Buy** (Google W/S)   |
| Secrets mgmt        | Shopify EJSON + Vault           | 1Password, Doppler, Infisical   | **Buy** (1Password)    |
| Audit logs          | Google internal                 | Custom on Supabase              | **Build**              |
| Access reviews      | SOC2 quarterly                  | Vanta, Drata                    | **Buy** (Vanta) for SOC2 |
| Vulnerability scan  | Meta internal scanners          | GitHub Dependabot, Snyk free    | **Buy** (free tier)    |
| Endpoint MDM        | Google Beyond Corp              | Kandji, Jamf, Hexnode           | **Skip** until 25+     |

### Finance & ops

| Tool                | Big-co reference        | Cheap / OSS equivalent          | Build vs Buy            |
| ------------------- | ----------------------- | ------------------------------- | ----------------------- |
| Expenses            | Concur, Brex            | Razorpay, Zoho Expense          | ✓ already covered       |
| Invoicing           | NetSuite                | Zoho Invoice, Refrens (India)   | **Buy**                 |
| Vendor / SaaS tracker | Vendr, Spendflo       | Notion DB, custom               | **Build**               |
| Bookkeeping         | NetSuite                | Zoho Books, Tally               | **Buy** (CA workflow)   |
| Procurement         | Coupa                   | Skip until 25+                  | **Skip**                |

### Internal communication

| Tool                | Big-co reference        | Cheap / OSS equivalent          | Build vs Buy           |
| ------------------- | ----------------------- | ------------------------------- | ---------------------- |
| Chat                | Meta Workplace Chat     | Slack, Discord                  | ✓ being built          |
| Announcements       | Meta Workplace          | Custom, Notion homepage         | **Build**              |
| Polls / sentiment   | Officevibe, Workplace   | Tally, Typeform                 | **Build** lite         |
| Town halls / video  | Zoom                    | Google Meet, Zoom               | **Buy**                |
| Org-wide email      | Google Groups           | Resend + lists                  | **Build** on Resend    |

### Analytics

| Tool                | Big-co reference        | Cheap / OSS equivalent              | Build vs Buy           |
| ------------------- | ----------------------- | ----------------------------------- | ---------------------- |
| Product analytics   | Meta internal, Mixpanel | PostHog, Plausible                  | **Buy** (PostHog)      |
| Internal BI         | Looker                  | Metabase, Lightdash                 | **Buy** (Metabase OSS) |
| Internal dashboards | Meta Unidash            | Grafana, Metabase                   | **Buy**                |
| Data warehouse      | BigQuery                | Supabase pg + dbt, Motherduck       | **Build later**        |

### Engineering platform

| Tool                          | Big-co reference                  | Cheap / OSS equivalent      | Build vs Buy        |
| ----------------------------- | --------------------------------- | --------------------------- | ------------------- |
| Preview environments          | Vercel, Meta sandboxes            | Vercel, Railway             | **Buy** (Vercel)    |
| Internal dev portal           | Spotify Backstage                 | Backstage OSS               | **Skip** (≥30 eng)  |
| Service catalog               | Google Moma                       | Backstage, custom           | **Skip** for now    |
| Internal API gateway          | Stripe internal                   | Kong, custom                | **Skip** for now    |
| Job runner / cron             | Meta Async                        | Inngest, Trigger.dev, pg cron | **Buy** (Inngest)  |

---

## 2. Prioritized "next 6 to build" into the IGLP workspace

These are picked because they (a) benefit from sharing IGLP's auth + RLS, (b) deliver visible day-1 value at 10 people, and (c) don't have a SaaS option that's worth the per-seat cost in INR yet.

### #1 — Audit log
**Why first.** Once chat moderation, expense approvals and admin actions exist, you need an immutable "who did what, when" trail. It is cheap to build (one `audit_events` Postgres table + RLS), eliminates "did you really delete that?" arguments, and is required the day you talk to your first compliance-conscious enterprise customer.
**Surface area:** task assigns, expense approvals, file delete, chat moderation, role changes, login events.

### #2 — Announcements / broadcast page
**Why.** Right now important news either lives in chat (where it scrolls away) or in email (which gets ignored). A pinned, paginated announcements feed in-app, with an unread badge and an admin composer, costs ~½ day and replaces three Slack pins. Big-co reference: Meta Workplace's "Posts" pattern.
**Bonus:** broadcast → also fan-out via Hostinger SMTP for an "important" flag.

### #3 — Leave / PTO tracker
**Why.** A 10-person Indian team doing leave-by-WhatsApp is the #1 source of avoidable friction. A simple `leave_requests` table with admin approval, a balance counter, and ICS export to Google Calendar is a one-day build that pays back forever. Indian payroll vendors don't expose this nicely.

### #4 — Onboarding checklist
**Why.** You're already invite-by-magic-link. The moment a user accepts, auto-instantiate a templated checklist (sign IP agreement, set up 1Password, read company handbook page X, intro post in announcements). This compounds: every new hire bootstraps faster than the last. Stripe documents this culture as "Trailhead"; Meta's bootcamp is the original.

### #5 — Internal docs / wiki (lite)
**Why.** Tasks accumulate but knowledge doesn't. A flat wiki — pages with markdown, simple tree, full-text search via Postgres `tsvector`, no nested collab cursors — replaces Notion for an Indian 10-person team and keeps everything inside RLS. Shopify ran on a Vault wiki from ~150 people for seven years.
**Don't:** try to build Notion. Pages + folders + search is enough.

### #6 — Company calendar (holidays + leave + key dates)
**Why.** Once leave exists, surface it. A read-only month/agenda view that overlays approved leaves, public Indian holidays (DB-seeded), and admin-posted "company dates" (releases, town halls) closes the loop on #2 and #3. ICS feed lets people subscribe in Google Calendar.

> **Picks #7–#10 (deferred)**: vendor & subscription tracker, internal status/incident log, performance review / 1:1 notes, time tracking. All are useful but become valuable closer to 15–25 people, not now.

---

## 3. Buy vs Build matrix

| Tool                        | Verdict        | Reasoning                                                                              |
| --------------------------- | -------------- | -------------------------------------------------------------------------------------- |
| Task tracker (vs Linear)    | **Build (kept)** | Yours integrates with admin assigns + Supabase auth; only buy Linear if eng team ≥10. |
| Internal chat               | **Build (kept)** | Already underway; admin oversight + RLS is the differentiator vs Slack.               |
| Audit log                   | **Build**      | Trivial in Postgres, sky-high trust value, no good per-seat SaaS at this size.        |
| Wiki                        | **Build lite** | Notion is fine but $10/seat × 10 + data leaves your DB. Build a 200-line page CRUD.   |
| Secrets management          | **Buy** (1Password) | Don't roll your own crypto. ₹250/user/mo is cheaper than one leak.                  |
| Error tracking              | **Buy** (Sentry free) | Free tier covers 10 people; building this is a year of work.                      |
| Feature flags               | **Build small**| A `feature_flags` table + admin toggle UI is half a day; revisit Unleash at 25 eng.   |
| Status page (internal)      | **Build**      | Manual incident log on a single page beats Statuspage's enterprise-y onboarding.       |
| SSO                         | **Buy** (Google Workspace) | You're already on Google for email; enable Google login, done.                |
| Payroll (India)             | **Buy** (RazorpayX) | Indian tax + PF + ESI compliance is not a build problem.                          |
| Vendor / SaaS tracker       | **Build**      | A `subscriptions` table with renewal_date + monthly_cost in INR is one afternoon.      |
| Performance review          | **Skip / build later** | At 10 people, do 1:1 docs in the wiki. Revisit Lattice at 25+.                |

---

## 4. Real-world references

These are primary sources documenting what real big-tech companies run internally — not generic listicles.

1. **Inside Meta's Engineering Culture (Pragmatic Engineer)** — confirms Meta's "internal tool for everything" stance and that internal-tools engineers are first-class citizens. <https://newsletter.pragmaticengineer.com/p/facebook>
2. **Meta developer tools: Working at scale (Engineering at Meta)** — official post on how Meta builds dev tooling. <https://engineering.fb.com/2023/06/27/developer-tools/meta-developer-tools-open-source/>
3. **Sorbet: Stripe's type checker for Ruby (Stripe Dev Blog)** — example of Stripe building deep internal tooling. <https://stripe.dev/blog/sorbet-stripes-type-checker-for-ruby>
4. **Secrets at Shopify — Introducing EJSON (Shopify Engineering)** — how Shopify approached secrets management. <https://shopify.engineering/secrets-at-shopify-introducing-ejson>
5. **How Good Documentation Can Improve Productivity (Shopify Engineering)** — origin and role of Shopify's "Vault" internal wiki. <https://shopify.engineering/good-documentation-productivity>
6. **What Google's Intranet Looks Like (Blogoscoped)** — public account of Moma, Google's internal portal/wiki. <https://blogoscoped.com/archive/2007-11-28-n25.html>
7. **The Pragmatic Engineer 2025 Survey, Part 3** — distribution of internal developer-tool patterns at modern tech companies. <https://newsletter.pragmaticengineer.com/p/the-pragmatic-engineer-2025-survey-part-3>
8. **Stacked Diffs (Pragmatic Engineer)** — Meta Phabricator and the workflow it enabled. <https://newsletter.pragmaticengineer.com/p/stacked-diffs>
9. **How Linear approaches knowledge sharing (GitBook)** — small high-output team's documentation stack. <https://www.gitbook.com/blog/linear-and-gitbook-knowledge-sharing>
10. **Scaling engineering organisations (Stripe Atlas)** — Stripe's own guidance for what tooling matters as you scale. <https://stripe.com/atlas/guides/scaling-eng>

---

## 5. What to build next

The chat system being built right now closes IGLP's "real-time communication" gap; the rest of the year should be spent making that chat *trustworthy and durable* rather than adding more communication surfaces. Concretely, ship the **audit log** alongside chat (so admin moderation actions are recorded the day they're available), then layer in the **announcements page** (so chat doesn't get used as an org-wide PA system), then **leave tracker → onboarding checklist → wiki → company calendar** in that order. Each of those reuses your existing auth, RLS, and Resend/Hostinger plumbing, costs roughly half a day to two days of work, and replaces a SaaS subscription you'd otherwise pay per-seat in USD. Buy 1Password, Sentry, and Google Workspace today; defer Linear, Lattice, Vanta, and Backstage until you cross 20–25 people. The principle: build inward (anything that wants your auth, your data, your moderation), buy outward (anything that's a solved commodity priced per-seat in USD).
