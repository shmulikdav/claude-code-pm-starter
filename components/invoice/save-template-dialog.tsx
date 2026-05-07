"use client";

import { useState } from "react";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

type Line = { description: string; quantity: number; unitPriceCents: number };

type Props = {
  open: boolean;
  onClose: () => void;
  lines: Line[];
  notes: string;
  onSaved: () => void;
};

export default function SaveTemplateDialog({ open, onClose, lines, notes, onSaved }: Props) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSave() {
    if (name.trim() === "") {
      setError("Name is required");
      return;
    }
    if (lines.length === 0 || lines.every((l) => l.description.trim() === "")) {
      setError("Add at least one line item before saving as a template");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          notes: notes.trim() === "" ? null : notes.trim(),
          lines: lines.filter((l) => l.description.trim() !== ""),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Failed to save template");
        return;
      }
      onSaved();
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Save as template</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <Input
                label="Template name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Monthly retainer"
                error={error ?? undefined}
                autoFocus
              />
              <p className="text-sm text-ink-500">
                Saves the current line items and notes. Customer, invoice number, and dates are not
                stored.
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={onClose} disabled={submitting}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={submitting}>
                  {submitting ? "Saving…" : "Save template"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
