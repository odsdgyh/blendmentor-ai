"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  BookOpen,
  Box,
  Check,
  Image as ImageIcon,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from "lucide-react";
import { formatTimer } from "@/lib/utils";

interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: "user" | "admin";
  plan: "free" | "pro";
  timezone: string;
  dailySecondsRemaining: number;
  createdAt: string;
  progressCount: number;
  submissionsCount: number;
  messagesCount: number;
}

interface AdminLesson {
  id: string;
  moduleId: string;
  orderIndex: number;
  title: string;
  summary: string;
  contentMd: string;
  homeworkPrompt: string;
  isFreePreview: boolean;
}

interface AdminModule {
  id: string;
  orderIndex: number;
  title: string;
  description: string;
  requiredPlan: "free" | "pro";
  lessons: AdminLesson[];
}

interface AdminSubmission {
  id: string;
  userEmail: string;
  lessonTitle: string;
  fileUrl: string;
  userComment: string;
  aiFeedbackMd: string;
  score: number | null;
  status: string;
  createdAt: string;
}

interface AdminWebhook {
  id: string;
  eventType: string;
  status: string;
  createdAt: string;
}

interface AdminDashboardProps {
  stats: {
    totalUsers: number;
    proUsers: number;
    totalLessons: number;
    totalSubmissions: number;
    totalMessages: number;
  };
  users: AdminUser[];
  modules: AdminModule[];
  submissions: AdminSubmission[];
  webhooks: AdminWebhook[];
}

type AdminTab = "overview" | "users" | "curriculum" | "submissions";

export function AdminDashboard({
  stats,
  users: initialUsers,
  modules: initialModules,
  submissions: initialSubmissions,
  webhooks,
}: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [users, setUsers] = useState(initialUsers);
  const [modules, setModules] = useState(initialModules);
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");

  // New lesson form state
  const [newLessonModule, setNewLessonModule] = useState(initialModules[0]?.id || "");
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonSummary, setNewLessonSummary] = useState("");
  const [newLessonContent, setNewLessonContent] = useState("");
  const [newLessonFree, setNewLessonFree] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2800);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const updateUser = async (
    userId: string,
    payload: { plan?: "free" | "pro"; role?: "user" | "admin"; resetTimer?: boolean }
  ) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...payload }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        user: {
          id: string;
          plan: "free" | "pro";
          role: "user" | "admin";
          dailySecondsRemaining: number;
        };
      };
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                plan: data.user.plan,
                role: data.user.role,
                dailySecondsRemaining: data.user.dailySecondsRemaining,
              }
            : u
        )
      );
      flash("Пользователь обновлён");
    }
  };

  const createLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLessonModule || !newLessonTitle.trim() || !newLessonContent.trim()) return;
    const mod = modules.find((m) => m.id === newLessonModule);
    const nextOrder = (mod?.lessons.length ?? 0) + 1;

    const res = await fetch("/api/admin/lessons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moduleId: newLessonModule,
        orderIndex: nextOrder,
        title: newLessonTitle.trim(),
        summary: newLessonSummary.trim(),
        contentMd: newLessonContent.trim(),
        isFreePreview: newLessonFree,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as { lesson: AdminLesson };
      setModules((prev) =>
        prev.map((m) =>
          m.id === newLessonModule
            ? { ...m, lessons: [...m.lessons, data.lesson] }
            : m
        )
      );
      setNewLessonTitle("");
      setNewLessonSummary("");
      setNewLessonContent("");
      setNewLessonFree(false);
      flash("Урок добавлен");
    }
  };

  const toggleLessonFree = async (modId: string, lesson: AdminLesson) => {
    const res = await fetch("/api/admin/lessons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...lesson,
        moduleId: modId,
        isFreePreview: !lesson.isFreePreview,
      }),
    });
    if (res.ok) {
      setModules((prev) =>
        prev.map((m) =>
          m.id === modId
            ? {
                ...m,
                lessons: m.lessons.map((l) =>
                  l.id === lesson.id ? { ...l, isFreePreview: !l.isFreePreview } : l
                ),
              }
            : m
        )
      );
      flash("Доступ к уроку обновлён");
    }
  };

  const deleteLesson = async (modId: string, lessonId: string) => {
    const res = await fetch(`/api/admin/lessons?id=${encodeURIComponent(lessonId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setModules((prev) =>
        prev.map((m) =>
          m.id === modId
            ? { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) }
            : m
        )
      );
      flash("Урок удалён");
    }
  };

  const updateSubmissionScore = async (sub: AdminSubmission, score: number) => {
    const res = await fetch("/api/admin/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: sub.id,
        score,
        aiFeedbackMd: sub.aiFeedbackMd,
        status: "reviewed",
      }),
    });
    if (res.ok) {
      setSubmissions((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, score, status: "reviewed" } : s))
      );
      flash("Оценка обновлена");
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      (u.name || "").toLowerCase().includes(q)
    );
  });

  const conversion =
    stats.totalUsers > 0 ? Math.round((stats.proUsers / stats.totalUsers) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#17191b]">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#1a1d20]/95 backdrop-blur-md">
        <div className="mx-auto flex h-15 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="flex items-center gap-2 text-[#f1f3f5]">
              <span className="flex h-7 w-7 items-center justify-center rounded border border-[#e87d2e]/40 bg-[#e87d2e]/15 text-[#e87d2e]">
                <Box className="h-4 w-4" />
              </span>
              <span className="font-display text-sm font-bold">
                BlendMentor · Админ-панель
              </span>
            </Link>
            <Link
              href="/app"
              className="hidden text-xs text-[#a7aeb8] hover:text-[#f1f3f5] sm:inline"
            >
              Перейти к урокам
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {toast && (
              <span className="inline-flex items-center gap-1 rounded bg-[#7aa846]/18 px-2.5 py-1 text-xs text-[#c8e6a3]">
                <Check className="h-3.5 w-3.5" />
                {toast}
              </span>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.1] text-[#a7aeb8] hover:bg-[#262a2f] hover:text-[#f1f3f5]"
              aria-label="Выйти"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="mb-7 flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
          {(
            [
              { id: "overview", label: "Обзор", icon: Activity },
              { id: "users", label: "Пользователи", icon: Users },
              { id: "curriculum", label: "Программа и уроки", icon: BookOpen },
              { id: "submissions", label: "Работы (ДЗ)", icon: ImageIcon },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`btn-press inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium ${
                  active
                    ? "bg-[#e87d2e] text-[#141618]"
                    : "bg-[#22262b] text-[#a7aeb8] hover:text-[#f1f3f5]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <div className="rounded-xl border border-white/[0.1] bg-[#202327] p-5">
                <div className="text-xs text-[#959da8]">Пользователей</div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#f1f3f5]">
                  {stats.totalUsers}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.1] bg-[#202327] p-5">
                <div className="text-xs text-[#959da8]">Pro подписчиков</div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#e87d2e]">
                  {stats.proUsers}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.1] bg-[#202327] p-5">
                <div className="text-xs text-[#959da8]">Конверсия в Pro</div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#f1f3f5]">
                  {conversion}%
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.1] bg-[#202327] p-5">
                <div className="text-xs text-[#959da8]">Уроков в базе</div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#f1f3f5]">
                  {stats.totalLessons}
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.1] bg-[#202327] p-5">
                <div className="text-xs text-[#959da8]">Ответов AI / ДЗ</div>
                <div className="mt-1.5 font-display text-2xl font-bold text-[#f1f3f5]">
                  {stats.totalMessages} / {stats.totalSubmissions}
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#202327]">
              <div className="border-b border-white/[0.08] bg-[#262a2f] px-5 py-3 text-sm font-medium text-[#f1f3f5]">
                Лог событий биллинга (Dodo Webhooks)
              </div>
              {webhooks.length === 0 ? (
                <div className="px-5 py-6 text-sm text-[#8d96a2]">
                  Пока нет входящих событий вебхуков. Протестируйте оплату на
                  странице «Тариф».
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06] text-xs">
                  {webhooks.map((w) => (
                    <div
                      key={w.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
                    >
                      <span className="font-mono-key text-[#f4a261]">{w.eventType}</span>
                      <span className="text-[#9ccc65]">{w.status}</span>
                      <span className="text-[#838b96]">
                        {new Date(w.createdAt).toLocaleString("ru-RU")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* USERS TAB */}
        {tab === "users" && (
          <div className="space-y-4">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по email или имени..."
              className="w-full max-w-sm rounded-md border border-white/[0.12] bg-[#141618] px-3.5 py-2 text-sm text-[#f1f3f5] placeholder:text-[#666e78]"
            />

            <div className="overflow-x-auto rounded-xl border border-white/[0.1] bg-[#202327]">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#262a2f] text-xs text-[#a7aeb8]">
                    <th className="px-4 py-3">Пользователь</th>
                    <th className="px-4 py-3">Тариф</th>
                    <th className="px-4 py-3">Лимит (Free)</th>
                    <th className="px-4 py-3">Часовой пояс</th>
                    <th className="px-4 py-3">Активность</th>
                    <th className="px-4 py-3 text-right">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-xs">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-[#25292e]">
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#f1f3f5]">{u.name || "—"}</div>
                        <div className="text-[#8d96a2]">{u.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 font-medium ${
                            u.plan === "pro"
                              ? "bg-[#e87d2e]/20 text-[#f4a261]"
                              : "bg-white/[0.06] text-[#c6ccd4]"
                          }`}
                        >
                          {u.plan.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono-key text-[#d8dee6]">
                        {u.plan === "pro" ? "∞" : formatTimer(u.dailySecondsRemaining)}
                      </td>
                      <td className="px-4 py-3 font-mono-key text-[#959da8]">
                        {u.timezone}
                      </td>
                      <td className="px-4 py-3 text-[#a7aeb8]">
                        Уроков: {u.progressCount} · ДЗ: {u.submissionsCount} · Сообщ.:{" "}
                        {u.messagesCount}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateUser(u.id, {
                                plan: u.plan === "pro" ? "free" : "pro",
                              })
                            }
                            className="rounded border border-white/[0.12] bg-[#262a2f] px-2.5 py-1 text-[#f1f3f5] hover:border-[#e87d2e]"
                          >
                            {u.plan === "pro" ? "→ Free" : "→ Pro"}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateUser(u.id, { resetTimer: true })}
                            className="inline-flex items-center gap-1 rounded border border-white/[0.12] bg-[#262a2f] px-2.5 py-1 text-[#d8dee6] hover:border-[#4d88c4]"
                            title="Сбросить лимит до 20:00"
                          >
                            <RefreshCw className="h-3 w-3" />
                            20:00
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CURRICULUM TAB */}
        {tab === "curriculum" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={createLesson}
              className="h-fit space-y-3 rounded-xl border border-white/[0.1] bg-[#202327] p-5 lg:col-span-4"
            >
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#f1f3f5]">
                <Plus className="h-4 w-4 text-[#e87d2e]" />
                Добавить урок
              </h2>

              <select
                value={newLessonModule}
                onChange={(e) => setNewLessonModule(e.target.value)}
                className="w-full rounded-md border border-white/[0.12] bg-[#141618] px-3 py-2 text-xs text-[#f1f3f5]"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    Этап {m.orderIndex}: {m.title}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                value={newLessonTitle}
                onChange={(e) => setNewLessonTitle(e.target.value)}
                placeholder="Название урока"
                className="w-full rounded-md border border-white/[0.12] bg-[#141618] px-3 py-2 text-xs text-[#f1f3f5]"
              />

              <input
                type="text"
                value={newLessonSummary}
                onChange={(e) => setNewLessonSummary(e.target.value)}
                placeholder="Короткое описание"
                className="w-full rounded-md border border-white/[0.12] bg-[#141618] px-3 py-2 text-xs text-[#f1f3f5]"
              />

              <textarea
                rows={5}
                required
                value={newLessonContent}
                onChange={(e) => setNewLessonContent(e.target.value)}
                placeholder="Текст урока (Markdown)"
                className="w-full rounded-md border border-white/[0.12] bg-[#141618] px-3 py-2 text-xs text-[#f1f3f5]"
              />

              <label className="flex items-center gap-2 text-xs text-[#c6ccd4]">
                <input
                  type="checkbox"
                  checked={newLessonFree}
                  onChange={(e) => setNewLessonFree(e.target.checked)}
                />
                Доступен бесплатно (Free Preview)
              </label>

              <button
                type="submit"
                className="btn-press w-full rounded-md bg-[#e87d2e] px-4 py-2 text-sm font-semibold text-[#141618]"
              >
                Создать урок
              </button>
            </form>

            <div className="space-y-4 lg:col-span-8">
              {modules.map((m) => (
                <div
                  key={m.id}
                  className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#202327]"
                >
                  <div className="border-b border-white/[0.08] bg-[#262a2f] px-4 py-3 text-sm font-semibold text-[#f1f3f5]">
                    Этап {m.orderIndex} · {m.title}
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {m.lessons.map((l) => (
                      <div
                        key={l.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div className="text-[#dce1e7]">
                          {l.orderIndex}. {l.title}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleLessonFree(m.id, l)}
                            className={`rounded px-2.5 py-1 font-medium ${
                              l.isFreePreview
                                ? "bg-[#7aa846]/18 text-[#9ccc65]"
                                : "bg-white/[0.06] text-[#9aa2ad]"
                            }`}
                          >
                            {l.isFreePreview ? "Free" : "Pro"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLesson(m.id, l.id)}
                            className="rounded border border-white/[0.08] p-1 text-[#8d96a2] hover:border-[#d6554e]/50 hover:text-[#f2a7a2]"
                            aria-label="Удалить урок"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUBMISSIONS TAB */}
        {tab === "submissions" && (
          <div className="space-y-4">
            {submissions.length === 0 ? (
              <div className="rounded-xl border border-white/[0.1] bg-[#202327] p-6 text-sm text-[#8d96a2]">
                Загруженных домашних работ пока нет.
              </div>
            ) : (
              submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="grid grid-cols-1 gap-5 rounded-xl border border-white/[0.1] bg-[#202327] p-5 md:grid-cols-12"
                >
                  <div className="md:col-span-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sub.fileUrl}
                      alt={sub.lessonTitle}
                      className="max-h-48 w-full rounded-lg border border-white/[0.08] object-cover"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-8">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#f1f3f5]">
                        {sub.userEmail} · {sub.lessonTitle}
                      </span>
                      <span className="font-mono-key text-[#9ccc65]">
                        {sub.score ?? "—"}/100
                      </span>
                    </div>
                    {sub.userComment && (
                      <p className="text-xs text-[#a7aeb8]">
                        Комментарий: {sub.userComment}
                      </p>
                    )}
                    <div className="rounded-md bg-[#181a1d] p-3 text-xs text-[#c6ccd4] whitespace-pre-line">
                      {sub.aiFeedbackMd}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      {[70, 85, 95, 100].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => updateSubmissionScore(sub, val)}
                          className="rounded border border-white/[0.12] bg-[#262a2f] px-2.5 py-1 font-mono-key text-xs hover:border-[#e87d2e]"
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
