import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateHomeworkReview } from "@/lib/ai";

const submissionSchema = z.object({
  lessonId: z.string().min(1),
  fileUrl: z.string().min(1, "Добавьте ссылку или изображение рендера").max(2_500_000),
  userComment: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  if (user.plan !== "pro") {
    return NextResponse.json(
      {
        error: "PRO_REQUIRED",
        message: "Автоматическая проверка рендеров и сеток доступна только на тарифе Pro.",
      },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Проверьте данные отправки" },
      { status: 400 }
    );
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: parsed.data.lessonId },
  });
  if (!lesson) {
    return NextResponse.json({ error: "Урок не найден" }, { status: 404 });
  }

  const review = await generateHomeworkReview({
    lessonTitle: lesson.title,
    userComment: parsed.data.userComment || "",
    fileUrl: parsed.data.fileUrl,
  });

  const submission = await prisma.submission.create({
    data: {
      userId: user.id,
      lessonId: lesson.id,
      fileUrl: parsed.data.fileUrl,
      userComment: parsed.data.userComment || "",
      aiFeedbackMd: review.feedbackMd,
      score: review.score,
      status: "reviewed",
    },
  });

  return NextResponse.json({ submission });
}
