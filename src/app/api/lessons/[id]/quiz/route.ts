import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const quizSchema = z.object({
  score: z.number().min(0).max(100),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const { id } = await context.params;
  const lesson = await prisma.lesson.findUnique({ where: { id } });
  if (!lesson) {
    return NextResponse.json({ error: "Урок не найден" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = quizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверный балл" }, { status: 400 });
  }

  const progress = await prisma.userProgress.upsert({
    where: {
      userId_lessonId: {
        userId: user.id,
        lessonId: lesson.id,
      },
    },
    update: {
      status: "completed",
      quizScore: Math.round(parsed.data.score),
      completedAt: new Date(),
    },
    create: {
      userId: user.id,
      lessonId: lesson.id,
      status: "completed",
      quizScore: Math.round(parsed.data.score),
      completedAt: new Date(),
    },
  });

  return NextResponse.json({ progress });
}
