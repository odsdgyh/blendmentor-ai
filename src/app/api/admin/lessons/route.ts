import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const lessonSchema = z.object({
  id: z.string().optional(),
  moduleId: z.string().min(1),
  orderIndex: z.number().int().min(1).max(100),
  title: z.string().min(2).max(200),
  summary: z.string().max(400).optional(),
  contentMd: z.string().min(1),
  homeworkPrompt: z.string().max(1000).optional(),
  isFreePreview: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = lessonSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  }

  const lesson = await prisma.lesson.create({
    data: {
      moduleId: parsed.data.moduleId,
      orderIndex: parsed.data.orderIndex,
      title: parsed.data.title,
      summary: parsed.data.summary || "",
      contentMd: parsed.data.contentMd,
      homeworkPrompt: parsed.data.homeworkPrompt || "",
      isFreePreview: parsed.data.isFreePreview,
    },
  });

  return NextResponse.json({ lesson });
}

export async function PATCH(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = lessonSchema.extend({ id: z.string().min(1) }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  const lesson = await prisma.lesson.update({
    where: { id: parsed.data.id },
    data: {
      moduleId: parsed.data.moduleId,
      orderIndex: parsed.data.orderIndex,
      title: parsed.data.title,
      summary: parsed.data.summary || "",
      contentMd: parsed.data.contentMd,
      homeworkPrompt: parsed.data.homeworkPrompt || "",
      isFreePreview: parsed.data.isFreePreview,
    },
  });

  return NextResponse.json({ lesson });
}

export async function DELETE(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  await prisma.lesson.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
