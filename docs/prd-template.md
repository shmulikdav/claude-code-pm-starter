# PRD — Invoice Templates

> **Status:** Draft · **Author:** PM · **Date:** 2026-05-07

---

## Problem

Freelancers send the same shape of invoice over and over — same line items, same payment terms, same notes — but the "New Invoice" flow makes them retype it from scratch every time. This is the **single most-mentioned negative theme** in `workshop-data/feedback.csv`: 11 explicit requests for invoice templates (FB-0017, 0022, 0031, 0074, 0101, 0124, 0132, 0136, 0157, 0185, 0200), plus 5 closely-related requests for recurring invoice support (FB-0016, 0053, 0075, 0123, 0174) — 16 mentions in total, spanning all three plans (free / pro / team), all five feedback sources, and both English and Hebrew speakers. Indirect evidence in the codebase: [prisma/seed.ts:21-29](prisma/seed.ts:21) already hardcodes a `LINE_ITEM_TEMPLATES` array (Discovery session, Frontend week, Hourly consultation, etc.) — the seeded data acknowledges that real freelancers reuse a small set of line items, but nothing in the product surfaces that pattern to the user.

## Users

- **Primary:** Solo freelancers on the **free** and **pro** plans who send 5–50 invoices/month with a small set of repeated services (consulting hours, design retainers, translation by word count). They feel the retyping cost most acutely. 9 of the 11 template requests come from these tiers.
- **Secondary:** **team** plan users who want consistency across invoices (the same retainer language every month). 2 of 11 mentions.
- **Job-to-be-done:** "Send a new invoice for the work I always do, in under 30 seconds, without retyping line descriptions or payment terms."

## Acceptance criteria

- [ ] User can click "Save as template" on the new-invoice form ([components/invoice/invoice-form.tsx](components/invoice/invoice-form.tsx)) and provide a template name; on save, the current `lineItems` and `notes` are persisted as a Template record, **excluding** `customerId`, `number`, `issueDate`, and `dueDate`.
- [ ] User can visit `/templates` (new route) and see a list of their templates with name, line-item count, and updated date. List is scoped to `userId` (same pattern as [app/api/invoices/route.ts:8-12](app/api/invoices/route.ts:8)).
- [ ] User can rename or delete a template from the list. Deleting a template does **not** affect any invoice previously created from it.
- [ ] On the new-invoice page ([app/(dashboard)/invoices/new/page.tsx](app/(dashboard)/invoices/new/page.tsx)), user can pick a template from a dropdown above the form. Selecting it prefills `lineItems` and `notes`. Customer, invoice number, and due date remain blank — user must enter them.
- [ ] `POST /api/invoices` ([app/api/invoices/route.ts:19](app/api/invoices/route.ts:19)) optionally accepts `templateId` and records that this invoice was created from that template (for future analytics; not surfaced in UI yet).
- [ ] New users created via [prisma/seed.ts](prisma/seed.ts) get **3 starter templates** seeded automatically: "Hourly Consulting" (1 line: hourly rate), "Fixed-Price Project" (3 lines: discovery, implementation, handoff), "Monthly Retainer" (1 line: retainer block). Empty-state for `/templates` shows these immediately.
- [ ] All template CRUD endpoints enforce `userId` scoping — a user cannot read, edit, or delete another user's templates. Same `requireUser()` guard pattern as existing routes ([lib/auth.ts](lib/auth.ts)).
- [ ] Nav link "Templates" appears in the header between "Invoices" and "Customers" in [app/(dashboard)/layout.tsx:26-31](app/(dashboard)/layout.tsx:26).

## Files involved

**Schema (additive only — never edit `prisma/migrations/`):**
- [prisma/schema.prisma](prisma/schema.prisma) — add `Template` and `TemplateLine` models. `Template` has `id`, `userId`, `name`, `notes`, timestamps; relation to `User`. `TemplateLine` mirrors [LineItem](prisma/schema.prisma:59) (description, quantity, unitPriceCents) but FKs to Template.
- [prisma/seed.ts](prisma/seed.ts) — extend `main()` to create 3 starter templates per seeded user, reusing entries from the existing `LINE_ITEM_TEMPLATES` array at [prisma/seed.ts:21](prisma/seed.ts:21).

**API (new):**
- `app/api/templates/route.ts` — `GET` lists user's templates, `POST` creates one. Mirrors structure of [app/api/invoices/route.ts](app/api/invoices/route.ts).
- `app/api/templates/[id]/route.ts` — `PATCH` rename, `DELETE` remove. Both `userId`-scoped.

**API (modify):**
- [app/api/invoices/route.ts:19-39](app/api/invoices/route.ts:19) — extend `POST` body schema to accept optional `templateId`; if provided, validate it belongs to the user before recording.

**UI (new):**
- `app/(dashboard)/templates/page.tsx` — list view (server component, same pattern as [app/(dashboard)/invoices/page.tsx](app/(dashboard)/invoices/page.tsx)).
- `components/invoice/template-list.tsx` — client component for rename/delete inline actions. Use existing primitives in [components/ui/](components/ui/) — do **not** introduce new ones (per CLAUDE.md).
- `components/invoice/save-template-dialog.tsx` — small client modal triggered from the invoice form. Built from [Card](components/ui/card.tsx), [Input](components/ui/input.tsx), [Button](components/ui/button.tsx).

**UI (modify):**
- [components/invoice/invoice-form.tsx](components/invoice/invoice-form.tsx) — add "Save as template" button next to "Create invoice" at [components/invoice/invoice-form.tsx:119-123](components/invoice/invoice-form.tsx:119); accept new `templates` and `prefillFromTemplateId` props alongside the existing `customers` prop ([components/invoice/invoice-form.tsx:11-13](components/invoice/invoice-form.tsx:11)); add a template dropdown above the customer dropdown.
- [app/(dashboard)/invoices/new/page.tsx](app/(dashboard)/invoices/new/page.tsx) — fetch `templates` for the user (mirroring the existing `customers` fetch at [app/(dashboard)/invoices/new/page.tsx:7-10](app/(dashboard)/invoices/new/page.tsx:7)); accept `?templateId=` query param and pass through.
- [app/(dashboard)/layout.tsx:26-31](app/(dashboard)/layout.tsx:26) — add `<Link href="/templates">Templates</Link>` between Invoices and Customers.

**Tests (co-located, per CLAUDE.md):**
- `app/api/templates/route.test.ts`, `app/api/templates/[id]/route.test.ts` — `userId` scoping, CRUD happy paths.
- `components/invoice/invoice-form.test.tsx` — prefill behavior, "Save as template" submits the right payload.

## Out of scope

- **Recurring invoice schedules.** Templates are the prerequisite, but the cron/scheduling layer is a separate PRD. (FB-0016, 0053, 0075, 0123, 0174 will not be fully addressed by this work — call that out to those users explicitly.)
- **Template variables / placeholders** (`{{customer_name}}` etc.). v1 is plain duplication of fixed values.
- **Sharing templates across team-plan members.** The schema today has no `Team` model — only `User` ([prisma/schema.prisma:13](prisma/schema.prisma:13)). Per-user scoping only for v1.
- **Multi-currency on templates.** Currency lives on Invoice, not LineItem ([prisma/schema.prisma:49](prisma/schema.prisma:49)) — template instantiates with the user's default. Avoid the `MULTI_CURRENCY` flag (broken, per CLAUDE.md).
- **PDF preview of a template** — no rendering changes. PDF pipeline is mid-migration ([lib/pdf/](lib/pdf/)) — do not touch.
- **Editing a template's line items in place.** v1: rename + delete only. To "edit," user creates a new template from a fresh invoice. Revisit if users complain.
- **Auth changes.** [lib/auth.ts](lib/auth.ts) is intentionally messy and being refactored (per CLAUDE.md) — reuse `requireUser()` as-is, do not refactor.

## Open questions

1. **Customer-specific templates?** Some freelancers will want "Acme Corp monthly retainer" — a template scoped to one customer. v1 strips customer entirely. Eng should confirm: is customer-on-template a small add (one nullable FK) or does it complicate the prefill UX enough to defer?
2. **Number generation.** Invoice numbers are unique per user ([prisma/schema.prisma:56](prisma/schema.prisma:56)). Templates can't store a number. Should we auto-suggest the next sequential number when instantiating a template (e.g. `INV-0052` from the most recent), or leave it blank? Today the form leaves it blank ([components/invoice/invoice-form.tsx:19](components/invoice/invoice-form.tsx:19)).
3. **Should the "Save as template" button be visible in the invoice *detail* view too** ([app/(dashboard)/invoices/[id]/page.tsx](app/(dashboard)/invoices/[id]/page.tsx))? — i.e. "save this existing invoice's shape as a template after the fact." Probably yes, but adds scope to a second screen.
4. **Plan gating.** Free plan today has no documented limits. Do we cap templates at, say, 3 for free / unlimited for pro+? Not in `lib/flags.ts` — would need a product call.
5. **Default template.** If a user has one template marked "default," should the new-invoice form prefill it on page load? Saves a click but adds state. Defer unless usage data demands it.
6. **Hebrew labels.** ~40% of feedback rows are in Hebrew — does the team have an i18n story yet for new strings ("Templates", "Save as template", "New from template")? FB-0007, 0028, 0046, 0068, 0077 already complain about partial Hebrew support. Adding English-only strings may compound that.

---

*This skeleton is intentionally minimal. The Part 4 round-trip exercise teaches you to fill it in, then implement against it, then revise it based on what implementation surfaced. The revised version should be saved as `docs/prd-{feature}-v2.md`.*
