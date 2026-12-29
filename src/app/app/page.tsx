import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Lock, Play, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { secondsUntilMidnight } from "@/lib/limits";
import { formatClockHms, formatTimer } from "@/lib/utils";
import { AppHeader } from "@/components/AppHeader";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const modules = await prisma.module.findMany({
    orderBy: { orderIndex: "asc" },
    include: {
      lessons: {
        orderBy: { orderIndex: "asc" },
        include: {
          progress: {
            where: { userId: user.id },
          },
        },
      },
    },
  });

  const allLessons = modules.flatMap((m) => m.lessons);
  const completedCount = allLessons.filter(
    (l) => l.progress[0]?.status === "completed"
  ).length;
  const progressPct =
    allLessons.length > 0 ? Math.round((completedCount / allLessons.length) * 100) : 0;

  const nextLesson =
    allLessons.find((l) => {
      const unlocked = user.plan === "pro" || l.isFreePreview;
      return unlocked && l.progress[0]?.status !== "completed";
    }) ?? allLessons[0];

  const midnightCountdown = secondsUntilMidnight(user.timezone);

  return (
    <div className="min-h-screen bg-[#17191b]">
      <AppHeader user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top dashboard bar */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-white/[0.1] bg-[#202327] p-6 lg:col-span-8">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#f1f3f5] sm:text-3xl">
              Привет, {user.name || user.email.split("@")[0]}
            </h1>
            <p className="mt-1.5 text-sm text-[#a7aeb8]">
              Тариф:{" "}
              <span className="font-semibold text-[#f1f3f5]">
                {user.plan === "pro" ? "Pro (полный доступ)" : "Free (5 уроков, 20 мин/день)"}
              </span>
              {" · "}
              Часовой пояс: <span className="font-mono-key text-[#d8dee6]">{user.timezone}</span>
            </p>

            {/* Progress bar */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs text-[#a7aeb8]">
                <span>Прогресс по программе</span>
                <span className="font-mono-key text-[#f1f3f5]">
                  {completedCount} / {allLessons.length} ({progressPct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#141618]">
                <div
                  className="h-full rounded-full bg-[#e87d2e] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {nextLesson && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
                <div className="text-sm">
                  <div className="text-xs text-[#8d96a2]">Следующий шаг</div>
                  <div className="font-medium text-[#f1f3f5]">{nextLesson.title}</div>
                </div>
                <Link
                  href={`/app/lessons/${nextLesson.id}`}
                  className="btn-press inline-flex items-center gap-2 rounded-md bg-[#e87d2e] px-4 py-2 text-sm font-semibold text-[#141618] hover:bg-[#f28e42]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Продолжить
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-white/[0.1] bg-[#202327] p-6 lg:col-span-4">
            {user.plan === "pro" ? (
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#e87d2e]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Подписка Pro активна
                </div>
                <div className="mt-2 font-display text-2xl font-bold text-[#f1f3f5]">
                  Безлимит
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#a7aeb8]">
                  Открыты все 5 этапов, расширенная модель AI-наставника и
                  автоматическая проверка рендеров и сеток.
                </p>
              </div>
            ) : (
              <div>
                <div className="text-xs text-[#959da8]">Остаток времени на сегодня</div>
                <div className="mt-1.5 font-mono-key text-3xl font-bold text-[#f1f3f5]">
                  {formatTimer(user.dailySecondsRemaining)}
                </div>
                <p className="mt-2 text-xs text-[#8d96a2]">
                  Сброс до 20:00 в полночь (через{" "}
                  <span className="font-mono-key text-[#d8dee6]">
                    {formatClockHms(midnightCountdown)}
                  </span>
                  ).
                </p>
              </div>
            )}

            <Link
              href="/app/billing"
              className="btn-press mt-5 block w-full rounded-md border border-white/[0.14] bg-[#262a2f] px-4 py-2.5 text-center text-sm font-medium text-[#f1f3f5] hover:border-[#e87d2e]/60"
            >
              {user.plan === "pro" ? "Управление подпиской" : "Перейти на Pro"}
            </Link>
          </div>
        </section>

        {/* Curriculum Outliner */}
        <section className="mt-10 space-y-6">
          {modules.map((mod) => (
            <div
              key={mod.id}
              className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#1d2024]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#24282d] px-5 py-4">
                <div>
                  <div className="font-mono-key text-[11px] text-[#e87d2e]">
                    Этап {mod.orderIndex}
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#f1f3f5]">
                    {mod.title}
                  </h2>
                </div>
                <span
                  className={`rounded px-2.5 py-0.5 text-xs font-medium ${
                    mod.requiredPlan === "free"
                      ? "bg-[#7aa846]/15 text-[#9ccc65]"
                      : "bg-white/[0.06] text-[#a7aeb8]"
                  }`}
                >
                  {mod.requiredPlan === "free" ? "Базовый доступ" : "Требуется Pro"}
                </span>
              </div>

              <div className="divide-y divide-white/[0.06]">
                {mod.lessons.map((lesson) => {
                  const status = lesson.progress[0]?.status ?? "not_started";
                  const unlocked = user.plan === "pro" || lesson.isFreePreview;

                  return (
                    <Link
                      key={lesson.id}
                      href={unlocked ? `/app/lessons/${lesson.id}` : "/app/billing"}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#24282e]"
                    >
                      <div className="flex items-start gap-3.5">
                        <span className="mt-0.5 shrink-0">
                          {status === "completed" ? (
                            <CheckCircle2 className="h-5 w-5 text-[#9ccc65]" />
                          ) : unlocked ? (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/[0.2] font-mono-key text-[10px] text-[#a7aeb8]">
                              {lesson.orderIndex}
                            </span>
                          ) : (
                            <Lock className="h-4.5 w-4.5 text-[#7c8591]" />
                          )}
                        </span>
                        <div>
                          <div
                            className={`text-sm font-medium ${
                              unlocked ? "text-[#f1f3f5]" : "text-[#8d96a2]"
                            }`}
                          >
                            {lesson.title}
                          </div>
                          {lesson.summary && (
                            <div className="mt-0.5 text-xs text-[#838b96]">
                              {lesson.summary}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-xs">
                        {status === "completed" ? (
                          <span className="text-[#9ccc65]">
                            Пройден
                            {lesson.progress[0]?.quizScore != null
                              ? ` · ${lesson.progress[0].quizScore}%`
                              : ""}
                          </span>
                        ) : unlocked ? (
                          <span className="text-[#e87d2e]">Открыть</span>
                        ) : (
                          <span className="text-[#7c8591]">Только Pro</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
