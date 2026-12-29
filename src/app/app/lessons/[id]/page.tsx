import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { secondsUntilMidnight } from "@/lib/limits";
import { safeJsonParse, type HotkeyItem, type QuizQuestion } from "@/lib/utils";
import { LessonWorkspace } from "@/components/LessonWorkspace";

export const dynamic = "force-dynamic";

export default async function LessonPage(context: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await context.params;
  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: { module: true },
  });
  if (!lesson) notFound();

  if (user.plan === "free" && !lesson.isFreePreview) {
    redirect("/app/billing?reason=locked");
  }

  const [messages, submissions, progress] = await Promise.all([
    prisma.chatMessage.findMany({
      where: { userId: user.id, lessonId: lesson.id },
      orderBy: { createdAt: "asc" },
      select: { id: true, role: true, content: true },
    }),
    prisma.submission.findMany({
      where: { userId: user.id, lessonId: lesson.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        fileUrl: true,
        userComment: true,
        aiFeedbackMd: true,
        score: true,
        status: true,
      },
    }),
    prisma.userProgress.findUnique({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
    }),
  ]);

  return (
    <LessonWorkspace
      user={{
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        plan: user.plan,
        timezone: user.timezone,
        dailySecondsRemaining: user.dailySecondsRemaining,
        secondsUntilMidnight: secondsUntilMidnight(user.timezone),
      }}
      lesson={{
        id: lesson.id,
        title: lesson.title,
        summary: lesson.summary,
        contentMd: lesson.contentMd,
        homeworkPrompt: lesson.homeworkPrompt,
        blenderVersion: lesson.blenderVersion,
        moduleTitle: lesson.module.title,
        moduleOrder: lesson.module.orderIndex,
        orderIndex: lesson.orderIndex,
        hotkeys: safeJsonParse<HotkeyItem[]>(lesson.hotkeysJson, []),
        quiz: safeJsonParse<QuizQuestion[]>(lesson.quizJson, []),
      }}
      initialMessages={messages}
      initialSubmissions={submissions}
      initialCompleted={progress?.status === "completed"}
      initialQuizScore={progress?.quizScore ?? null}
    />
  );
}
