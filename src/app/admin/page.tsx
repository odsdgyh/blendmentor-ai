import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/app");

  const [users, modules, submissions, webhooks, totalMessages] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            progress: true,
            submissions: true,
            chatMessages: true,
          },
        },
      },
    }),
    prisma.module.findMany({
      orderBy: { orderIndex: "asc" },
      include: {
        lessons: {
          orderBy: { orderIndex: "asc" },
        },
      },
    }),
    prisma.submission.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: { select: { email: true } },
        lesson: { select: { title: true } },
      },
    }),
    prisma.webhookEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.chatMessage.count(),
  ]);

  return (
    <AdminDashboard
      stats={{
        totalUsers: users.length,
        proUsers: users.filter((u) => u.plan === "pro").length,
        totalLessons: modules.reduce((acc, m) => acc + m.lessons.length, 0),
        totalSubmissions: submissions.length,
        totalMessages,
      }}
      users={users.map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
        plan: u.plan,
        timezone: u.timezone,
        dailySecondsRemaining: u.dailySecondsRemaining,
        createdAt: u.createdAt.toISOString(),
        progressCount: u._count.progress,
        submissionsCount: u._count.submissions,
        messagesCount: u._count.chatMessages,
      }))}
      modules={modules.map((m) => ({
        id: m.id,
        orderIndex: m.orderIndex,
        title: m.title,
        description: m.description,
        requiredPlan: m.requiredPlan,
        lessons: m.lessons.map((l) => ({
          id: l.id,
          moduleId: l.moduleId,
          orderIndex: l.orderIndex,
          title: l.title,
          summary: l.summary,
          contentMd: l.contentMd,
          homeworkPrompt: l.homeworkPrompt,
          isFreePreview: l.isFreePreview,
        })),
      }))}
      submissions={submissions.map((s) => ({
        id: s.id,
        userEmail: s.user.email,
        lessonTitle: s.lesson.title,
        fileUrl: s.fileUrl,
        userComment: s.userComment,
        aiFeedbackMd: s.aiFeedbackMd,
        score: s.score,
        status: s.status,
        createdAt: s.createdAt.toISOString(),
      }))}
      webhooks={webhooks.map((w) => ({
        id: w.id,
        eventType: w.eventType,
        status: w.status,
        createdAt: w.createdAt.toISOString(),
      }))}
    />
  );
}
