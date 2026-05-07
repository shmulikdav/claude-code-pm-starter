"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
} from "@/components/ui/table";
import Button from "@/components/ui/button";

type TemplateRow = {
  id: string;
  name: string;
  lineCount: number;
  updatedAt: Date;
};

type Props = {
  templates: TemplateRow[];
};

export default function TemplateList({ templates }: Props) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);

  if (templates.length === 0) {
    return (
      <div className="text-ink-500 text-sm">
        No templates yet. Create one by clicking "Save as template" while building an invoice.
      </div>
    );
  }

  async function handleRename(id: string, currentName: string) {
    const next = window.prompt("New name", currentName);
    if (!next || next.trim() === "" || next === currentName) return;
    setPendingId(id);
    try {
      const res = await fetch(`/api/templates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: next.trim() }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        alert(body.error ?? "Failed to rename template");
        return;
      }
      router.refresh();
    } finally {
      setPendingId(null);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete template "${name}"? Existing invoices are not affected.`)) return;
    setPendingId(id);
    try {
      const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
      if (!res.ok) {
        alert("Failed to delete template");
        return;
      }
      router.refresh();
    } finally {
      setPendingId(null);
    }
  }

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeader>Name</TableHeader>
          <TableHeader>Lines</TableHeader>
          <TableHeader>Updated</TableHeader>
          <TableHeader></TableHeader>
        </TableRow>
      </TableHead>
      <TableBody>
        {templates.map((t) => (
          <TableRow key={t.id}>
            <TableCell className="font-medium">{t.name}</TableCell>
            <TableCell>{t.lineCount}</TableCell>
            <TableCell>{new Date(t.updatedAt).toLocaleDateString()}</TableCell>
            <TableCell>
              <div className="flex gap-2 justify-end">
                <Link href={`/invoices/new?templateId=${t.id}`}>
                  <Button variant="secondary" size="sm">
                    New invoice
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={pendingId === t.id}
                  onClick={() => handleRename(t.id, t.name)}
                >
                  Rename
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={pendingId === t.id}
                  onClick={() => handleDelete(t.id, t.name)}
                >
                  Delete
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
