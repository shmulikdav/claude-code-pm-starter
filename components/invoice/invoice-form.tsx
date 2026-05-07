// components/invoice/invoice-form.tsx
"use client";

import { useState } from "react";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import SaveTemplateDialog from "@/components/invoice/save-template-dialog";

type Customer = { id: string; name: string };

type DraftLine = { description: string; quantity: number; unitPriceCents: number };

type TemplateOption = {
  id: string;
  name: string;
  notes: string | null;
  lines: DraftLine[];
};

type Props = {
  customers: Customer[];
  templates?: TemplateOption[];
  initialTemplateId?: string;
};

export default function InvoiceForm({ customers, templates = [], initialTemplateId }: Props) {
  const initialTemplate = initialTemplateId
    ? templates.find((t) => t.id === initialTemplateId)
    : undefined;

  const [templateId, setTemplateId] = useState<string>(initialTemplate?.id ?? "");
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [number, setNumber] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState(initialTemplate?.notes ?? "");
  const [lines, setLines] = useState<DraftLine[]>(
    initialTemplate?.lines.length
      ? initialTemplate.lines.map((l) => ({
          description: l.description,
          quantity: l.quantity,
          unitPriceCents: l.unitPriceCents,
        }))
      : [{ description: "", quantity: 1, unitPriceCents: 0 }]
  );
  const [submitting, setSubmitting] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);

  function applyTemplate(id: string) {
    setTemplateId(id);
    if (id === "") return;
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    setNotes(t.notes ?? "");
    setLines(
      t.lines.length > 0
        ? t.lines.map((l) => ({
            description: l.description,
            quantity: l.quantity,
            unitPriceCents: l.unitPriceCents,
          }))
        : [{ description: "", quantity: 1, unitPriceCents: 0 }]
    );
  }

  function updateLine(idx: number, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  }

  function addLine() {
    setLines((prev) => [...prev, { description: "", quantity: 1, unitPriceCents: 0 }]);
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          number,
          dueDate,
          lineItems: lines,
          templateId: templateId || undefined,
        }),
      });
      if (res.ok) {
        window.location.href = "/invoices";
      } else {
        alert("Failed to create invoice");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New invoice</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-4">
          {templates.length > 0 && (
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-ink-700">Start from template</label>
              <select
                value={templateId}
                onChange={(e) => applyTemplate(e.target.value)}
                className="px-3 py-2 border border-ink-300 rounded-md"
              >
                <option value="">— Blank invoice —</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-ink-700">Customer</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="px-3 py-2 border border-ink-300 rounded-md"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Invoice number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="INV-0051"
          />

          <Input
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />

          <div>
            <h4 className="text-sm font-medium text-ink-700 mb-2">Line items</h4>
            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 mb-2">
                <Input
                  className="col-span-6"
                  placeholder="Description"
                  value={line.description}
                  onChange={(e) => updateLine(idx, { description: e.target.value })}
                />
                <Input
                  className="col-span-2"
                  type="number"
                  placeholder="Qty"
                  value={line.quantity}
                  onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                />
                <Input
                  className="col-span-4"
                  type="number"
                  placeholder="Unit price (cents)"
                  value={line.unitPriceCents}
                  onChange={(e) => updateLine(idx, { unitPriceCents: Number(e.target.value) })}
                />
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={addLine}>
              + Add line
            </Button>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-ink-700">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="px-3 py-2 border border-ink-300 rounded-md min-h-[72px]"
              placeholder="Payment terms, thank-you note, etc."
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSaveDialogOpen(true)} disabled={submitting}>
              Save as template
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Saving…" : "Create invoice"}
            </Button>
          </div>
        </div>

        <SaveTemplateDialog
          open={saveDialogOpen}
          onClose={() => setSaveDialogOpen(false)}
          lines={lines}
          notes={notes}
          onSaved={() => {
            // no-op for now; templates will appear next time the new-invoice page renders
          }}
        />
      </CardContent>
    </Card>
  );
}
