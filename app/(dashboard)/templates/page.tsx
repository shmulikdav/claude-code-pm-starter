import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import TemplateList from "@/components/invoice/template-list";

export default async function TemplatesPage() {
  const user = await requireUser();
  const templates = await prisma.template.findMany({
    where: { userId: user.id },
    include: { lines: true },
    orderBy: { updatedAt: "desc" },
  });

  const rows = templates.map((t) => ({
    id: t.id,
    name: t.name,
    lineCount: t.lines.length,
    updatedAt: t.updatedAt,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink-900">Templates</h1>
      </div>
      <TemplateList templates={rows} />
    </div>
  );
}
