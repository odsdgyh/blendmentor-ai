import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateTutorReply } from "@/lib/ai";
import { secondsUntilMidnight } from "@/lib/limits";

const chatSchema = z.object({
  lessonId: z.string().min(1),
  message: z.string().min(1, "Введите вопрос").max(2000),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Некорректный запрос" },
      { status: 400 }
    );
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: parsed.data.lessonId },
    include: { module: true },
  });
  if (!lesson) {
    return NextResponse.json({ error: "Урок не найден" }, { status: 404 });
  }

  if (user.plan === "free" && !lesson.isFreePreview) {
    return NextResponse.json(
      { error: "PLAN_LOCKED", message: "Этот урок доступен только на тарифе Pro." },
      { status: 403 }
    );
  }

  if (user.plan === "free" && user.dailySecondsRemaining <= 0) {
    return NextResponse.json(
      {
        error: "LIMIT_REACHED",
        message: "Дневной лимит 20 минут исчерпан.",
        secondsUntilMidnight: secondsUntilMidnight(user.timezone),
      },
      { status: 429 }
    );
  }

  const history = await prisma.chatMessage.findMany({
    where: { userId: user.id, lessonId: lesson.id },
    orderBy: { createdAt: "asc" },
    take: 12,
  });

  const userMsg = await prisma.chatMessage.create({
    data: {
      userId: user.id,
      lessonId: lesson.id,
      role: "user",
      content: parsed.data.message.trim(),
    },
  });

  // Mark lesson in_progress if not completed
  await prisma.userProgress.upsert({
    where: {
      userId_lessonId: {
        userId: user.id,
        lessonId: lesson.id,
      },
    },
    update: {},
    create: {
      userId: user.id,
      lessonId: lesson.id,
      status: "in_progress",
    },
  });

  const reply = await generateTutorReply({
    lessonTitle: lesson.title,
    moduleTitle: lesson.module.title,
    blenderVersion: lesson.blenderVersion,
    plan: user.plan,
    userMessage: parsed.data.message.trim(),
    history: history.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  });

  const assistantMsg = await prisma.chatMessage.create({
    data: {
      userId: user.id,
      lessonId: lesson.id,
      role: "assistant",
      content: reply.content,
      tokensUsed: reply.tokensUsed,
    },
  });

  return NextResponse.json({
    userMessage: userMsg,
    assistantMessage: assistantMsg,
  });
}
