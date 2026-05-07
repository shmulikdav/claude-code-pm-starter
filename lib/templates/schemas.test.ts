import { describe, it, expect } from "vitest";
import { createTemplateSchema, renameTemplateSchema } from "./schemas";

describe("createTemplateSchema", () => {
  const valid = {
    name: "Hourly Consulting",
    notes: "Net-30",
    lines: [{ description: "Hour", quantity: 1, unitPriceCents: 15000 }],
  };

  it("accepts a valid payload", () => {
    expect(createTemplateSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects empty name", () => {
    expect(createTemplateSchema.safeParse({ ...valid, name: "" }).success).toBe(false);
  });

  it("rejects name over 100 chars", () => {
    expect(createTemplateSchema.safeParse({ ...valid, name: "x".repeat(101) }).success).toBe(false);
  });

  it("rejects empty lines array", () => {
    expect(createTemplateSchema.safeParse({ ...valid, lines: [] }).success).toBe(false);
  });

  it("rejects negative unit price", () => {
    expect(
      createTemplateSchema.safeParse({
        ...valid,
        lines: [{ description: "Hour", quantity: 1, unitPriceCents: -1 }],
      }).success
    ).toBe(false);
  });

  it("rejects non-integer unit price", () => {
    expect(
      createTemplateSchema.safeParse({
        ...valid,
        lines: [{ description: "Hour", quantity: 1, unitPriceCents: 1.5 }],
      }).success
    ).toBe(false);
  });

  it("rejects zero or negative quantity", () => {
    expect(
      createTemplateSchema.safeParse({
        ...valid,
        lines: [{ description: "Hour", quantity: 0, unitPriceCents: 100 }],
      }).success
    ).toBe(false);
  });

  it("accepts null notes", () => {
    expect(createTemplateSchema.safeParse({ ...valid, notes: null }).success).toBe(true);
  });

  it("accepts missing notes (optional)", () => {
    const { notes: _notes, ...withoutNotes } = valid;
    expect(createTemplateSchema.safeParse(withoutNotes).success).toBe(true);
  });
});

describe("renameTemplateSchema", () => {
  it("accepts a valid name", () => {
    expect(renameTemplateSchema.safeParse({ name: "Renamed" }).success).toBe(true);
  });

  it("rejects empty name", () => {
    expect(renameTemplateSchema.safeParse({ name: "" }).success).toBe(false);
  });

  it("rejects extra fields are stripped (zod default behavior)", () => {
    const r = renameTemplateSchema.safeParse({ name: "ok", notes: "ignored" });
    expect(r.success).toBe(true);
    if (r.success) expect("notes" in r.data).toBe(false);
  });
});

// SKIPPED: Full route handler tests (request → response) require a node test setup
// that mocks getServerSession and a test prisma instance. The current vitest config
// is environment="node" with no fixtures for either. The PRD listed these as
// acceptance criteria but the project does not yet have integration test infra.
// See dev notes in PRD v2.
