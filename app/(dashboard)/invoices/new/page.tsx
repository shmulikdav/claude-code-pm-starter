import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import InvoiceForm from "@/components/invoice/invoice-form";

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: { templateId?: string };
}) {
  const user = await requireUser();
  const [customers, templates] = await Promise.all([
    prisma.customer.findMany({
      where: { userId: user.id },
      orderBy: { name: "asc" },
    }),
    prisma.template.findMany({
      where: { userId: user.id },
      include: { lines: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const templateOptions = templates.map((t) => ({
    id: t.id,
    name: t.name,
    notes: t.notes,
    lines: t.lines.map((l) => ({
      description: l.description,
      quantity: l.quantity,
      unitPriceCents: l.unitPriceCents,
    })),
  }));

  const initialTemplateId = searchParams.templateId
    ? templates.find((t) => t.id === searchParams.templateId)?.id
    : undefined;

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-ink-900 mb-6">New invoice</h1>
      <InvoiceForm
        customers={customers.map((c) => ({ id: c.id, name: c.name }))}
        templates={templateOptions}
        initialTemplateId={initialTemplateId}
      />
    </div>
  );
}
