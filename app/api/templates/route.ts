import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { createTemplateSchema } from "@/lib/templates/schemas";

export async function GET() {
  try {
    const user = await requireUser();
    const templates = await prisma.template.findMany({
      where: { userId: user.id },
      include: { lines: true },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json(templates);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const parsed = createTemplateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body", issues: parsed.error.issues }, { status: 400 });
    }
    const { name, notes, lines } = parsed.data;

    const template = await prisma.template.create({
      data: {
        userId: user.id,
        name,
        notes: notes ?? null,
        lines: { create: lines },
      },
      include: { lines: true },
    });

    return NextResponse.json(template, { status: 201 });
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "P2002") {
      return NextResponse.json({ error: "A template with that name already exists" }, { status: 409 });
    }
    if ((e as Error).message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to create template" }, { status: 500 });
  }
}
