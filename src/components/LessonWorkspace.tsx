"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
  Upload,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import {
  formatClockHms,
  formatTimer,
  type HotkeyItem,
  type QuizQuestion,
} from "@/lib/utils";

interface LessonWorkspaceProps {
  user: {
    id: string;
    email: string;
    name?: string | null;
    role: "user" | "admin";
    plan: "free" | "pro";
    timezone: string;
    dailySecondsRemaining: number;
    secondsUntilMidnight: number;
  };
  lesson: {
    id: string;
    title: string;
    summary: string;
    contentMd: string;
    homeworkPrompt: string;
    blenderVersion: string;
    moduleTitle: string;
    moduleOrder: number;
    orderIndex: number;
    hotkeys: HotkeyItem[];
    quiz: QuizQuestion[];
  };
  initialMessages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
  }>;
  initialSubmissions: Array<{
    id: string;
    fileUrl: string;
    userComment: string;
    aiFeedbackMd: string;
    score: number | null;
    status: string;
  }>;
  initialCompleted: boolean;
  initialQuizScore: number | null;
}

type SideTab = "chat" | "quiz" | "homework";

export function LessonWorkspace({
  user,
  lesson,
  initialMessages,
  initialSubmissions,
  initialCompleted,
  initialQuizScore,
}: LessonWorkspaceProps) {
  const [tab, setTab] = useState<SideTab>("chat");
  const [secondsLeft, setSecondsLeft] = useState(user.dailySecondsRemaining);
  const [midnightLeft, setMidnightLeft] = useState(user.secondsUntilMidnight);
  const [isPausedIdle, setIsPausedIdle] = useState(false);

  // Chat state
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Quiz state
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(initialCompleted);
  const [quizScore, setQuizScore] = useState<number | null>(initialQuizScore);
  const [savingQuiz, setSavingQuiz] = useState(false);

  // Homework state
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [fileUrl, setFileUrl] = useState("");
  const [comment, setComment] = useState("");
  const [submittingHw, setSubmittingHw] = useState(false);
  const [hwError, setHwError] = useState("");

  const lastActivityRef = useRef<number>(Date.now());
  const limitReached = user.plan === "free" && secondsLeft <= 0;

  // Track user activity (auto-pause after 3 min idle per SPEC 2.2)
  useEffect(() => {
    if (user.plan === "pro") return;

    const markActive = () => {
      lastActivityRef.current = Date.now();
      setIsPausedIdle(false);
    };

    window.addEventListener("pointerdown", markActive);
    window.addEventListener("keydown", markActive);
    window.addEventListener("scroll", markActive, { passive: true });

    const interval = window.setInterval(async () => {
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs > 3 * 60 * 1000) {
        setIsPausedIdle(true);
        return;
      }

      if (document.hidden) return;

      try {
        const res = await fetch("/api/practice/tick", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ seconds: 10 }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            dailySecondsRemaining: number | null;
            secondsUntilMidnight: number;
          };
          if (typeof data.dailySecondsRemaining === "number") {
            setSecondsLeft(data.dailySecondsRemaining);
          }
          if (typeof data.secondsUntilMidnight === "number") {
            setMidnightLeft(data.secondsUntilMidnight);
          }
        }
      } catch {
        // Ignore transient network hiccups
      }
    }, 10_000);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pointerdown", markActive);
      window.removeEventListener("keydown", markActive);
      window.removeEventListener("scroll", markActive);
    };
  }, [user.plan]);

  // Countdown tick to midnight when limit is reached
  useEffect(() => {
    if (!limitReached) return;
    const t = window.setInterval(() => {
      setMidnightLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [limitReached]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending || limitReached) return;
    setChatError("");
    setSending(true);
    lastActivityRef.current = Date.now();

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          message: input.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        secondsUntilMidnight?: number;
        userMessage?: { id: string; role: "user" | "assistant"; content: string };
        assistantMessage?: { id: string; role: "user" | "assistant"; content: string };
      };

      if (res.status === 429) {
        setSecondsLeft(0);
        if (typeof data.secondsUntilMidnight === "number") {
          setMidnightLeft(data.secondsUntilMidnight);
        }
        setSending(false);
        return;
      }

      if (!res.ok) {
        setChatError(data.message || data.error || "Ошибка ответа AI");
        setSending(false);
        return;
      }

      if (data.userMessage && data.assistantMessage) {
        setMessages((prev) => [...prev, data.userMessage!, data.assistantMessage!]);
      }
      setInput("");
    } catch {
      setChatError("Не удалось отправить сообщение");
    } finally {
      setSending(false);
    }
  };

  const handleQuizSubmit = async () => {
    if (lesson.quiz.length === 0) {
      setSavingQuiz(true);
      await fetch(`/api/lessons/${lesson.id}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score: 100 }),
      });
      setQuizScore(100);
      setQuizSubmitted(true);
      setSavingQuiz(false);
      return;
    }

    let correct = 0;
    for (const q of lesson.quiz) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    const pct = Math.round((correct / lesson.quiz.length) * 100);

    setSavingQuiz(true);
    try {
      await fetch(`/api/lessons/${lesson.id}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score: pct }),
      });
      setQuizScore(pct);
      setQuizSubmitted(true);
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleHomeworkFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setHwError("Файл больше 1.5 МБ. Загрузите сжатый PNG/JPG или укажите ссылку.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFileUrl(reader.result);
        setHwError("");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileUrl.trim()) {
      setHwError("Загрузите скриншот рендера или вставьте ссылку.");
      return;
    }
    setHwError("");
    setSubmittingHw(true);

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          fileUrl: fileUrl.trim(),
          userComment: comment.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        submission?: {
          id: string;
          fileUrl: string;
          userComment: string;
          aiFeedbackMd: string;
          score: number | null;
          status: string;
        };
      };

      if (!res.ok) {
        setHwError(data.message || data.error || "Ошибка проверки работы");
        setSubmittingHw(false);
        return;
      }

      if (data.submission) {
        setSubmissions((prev) => [data.submission!, ...prev]);
        setFileUrl("");
        setComment("");
      }
    } catch {
      setHwError("Не удалось отправить работу");
    } finally {
      setSubmittingHw(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#17191b]">
      <AppHeader user={user} liveSeconds={secondsLeft} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 text-sm text-[#a7aeb8] hover:text-[#f1f3f5]"
          >
            <ArrowLeft className="h-4 w-4" />
            К программе обучения
          </Link>

          <div className="flex items-center gap-3 text-xs text-[#959da8]">
            {isPausedIdle && user.plan === "free" && (
              <span className="rounded bg-[#2a2e33] px-2 py-0.5 text-[#f4a261]">
                Таймер на паузе (нет активности)
              </span>
            )}
            <span className="font-mono-key">{lesson.blenderVersion}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Lesson Theory + Hotkeys */}
          <article className="rounded-xl border border-white/[0.1] bg-[#202327] p-6 sm:p-8 lg:col-span-7">
            <div className="font-mono-key text-xs text-[#e87d2e]">
              Этап {lesson.moduleOrder} · Урок {lesson.orderIndex}
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#f1f3f5] sm:text-3xl">
              {lesson.title}
            </h1>
            {lesson.summary && (
              <p className="mt-2 text-sm leading-relaxed text-[#a7aeb8]">
                {lesson.summary}
              </p>
            )}

            {lesson.hotkeys.length > 0 && (
              <div className="mt-6 rounded-lg border border-white/[0.08] bg-[#181a1d] p-4">
                <div className="mb-3 text-xs font-medium text-[#d8dee6]">
                  Горячие клавиши урока
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {lesson.hotkeys.map((hk) => (
                    <div key={hk.keys} className="flex items-center gap-2.5 text-xs">
                      <span className="keycap shrink-0">{hk.keys}</span>
                      <span className="text-[#a7aeb8]">{hk.action}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="lesson-prose mt-6">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {lesson.contentMd}
              </ReactMarkdown>
            </div>

            {lesson.homeworkPrompt && (
              <div className="mt-8 rounded-lg border border-[#e87d2e]/30 bg-[#e87d2e]/8 p-5">
                <div className="text-xs font-semibold text-[#f4a261]">
                  Домашнее задание
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#dce1e7]">
                  {lesson.homeworkPrompt}
                </p>
              </div>
            )}
          </article>

          {/* Right: Interactive AI Tutor, Quiz & Homework Review */}
          <aside className="flex flex-col overflow-hidden rounded-xl border border-white/[0.1] bg-[#202327] lg:col-span-5 lg:max-h-[calc(100vh-7rem)] lg:sticky lg:top-20">
            <div className="flex border-b border-white/[0.08] bg-[#262a2f]" role="tablist">
              {(
                [
                  { id: "chat", label: "AI-тьютор", icon: MessageSquareText },
                  { id: "quiz", label: "Квиз", icon: Sparkles },
                  { id: "homework", label: "Проверка ДЗ", icon: Upload },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={`flex flex-1 items-center justify-center gap-1.5 py-3 text-xs font-medium transition-colors ${
                      active
                        ? "border-b-2 border-[#e87d2e] bg-[#202327] text-[#f1f3f5]"
                        : "text-[#959da8] hover:text-[#f1f3f5]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* CHAT TAB */}
            {tab === "chat" && (
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {messages.length === 0 && (
                    <div className="rounded-lg border border-white/[0.07] bg-[#181a1d] p-4 text-xs leading-relaxed text-[#9aa2ad]">
                      Задай любой вопрос по уроку «{lesson.title}». Например:
                      «Почему Bevel ломается?», «Какую горячую клавишу нажать?»,
                      «Как проверить нормали?»
                    </div>
                  )}

                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "ml-8 border border-[#e87d2e]/30 bg-[#e87d2e]/14 text-[#f1f3f5]"
                          : "mr-4 border border-white/[0.08] bg-[#181a1d] text-[#d2d7de]"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <div className="lesson-prose text-xs sm:text-sm">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        msg.content
                      )}
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                {limitReached ? (
                  <div className="border-t border-[#e87d2e]/35 bg-[#1b1410] p-4 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-sm font-semibold text-[#f4a261]">
                      <Clock className="h-4 w-4" />
                      Дневной лимит 20 минут исчерпан
                    </div>
                    <p className="mt-1 text-xs text-[#c6ccd4]">
                      Сброс в полночь через{" "}
                      <span className="font-mono-key text-[#f1f3f5]">
                        {formatClockHms(midnightLeft)}
                      </span>
                    </p>
                    <Link
                      href="/app/billing"
                      className="btn-press mt-3 inline-block rounded-md bg-[#e87d2e] px-4 py-2 text-xs font-semibold text-[#141618] hover:bg-[#f28e42]"
                    >
                      Перейти на Pro — безлимит
                    </Link>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSendChat}
                    className="border-t border-white/[0.08] bg-[#1b1e22] p-3"
                  >
                    {chatError && (
                      <div className="mb-2 text-xs text-[#f2a7a2]">{chatError}</div>
                    )}
                    <div className="flex items-end gap-2">
                      <textarea
                        rows={2}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void handleSendChat(e);
                          }
                        }}
                        placeholder="Спросить AI-наставника..."
                        className="flex-1 resize-none rounded-md border border-white/[0.12] bg-[#141618] px-3 py-2 text-sm text-[#f1f3f5] placeholder:text-[#666e78] focus:border-[#e87d2e] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sending || !input.trim()}
                        className="btn-press flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#e87d2e] text-[#141618] hover:bg-[#f28e42] disabled:opacity-50"
                        aria-label="Отправить вопрос"
                      >
                        {sending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* QUIZ TAB */}
            {tab === "quiz" && (
              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                {quizSubmitted && quizScore !== null && (
                  <div className="flex items-center gap-2.5 rounded-lg border border-[#7aa846]/35 bg-[#7aa846]/12 p-3.5 text-sm text-[#c8e6a3]">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <div>
                      Урок отмечен пройденным · результат:{" "}
                      <span className="font-mono-key font-bold">{quizScore}%</span>
                    </div>
                  </div>
                )}

                {lesson.quiz.length === 0 ? (
                  <div className="space-y-4 text-sm text-[#a7aeb8]">
                    <p>Для этого урока практический квиз в разработке — можно отметить урок пройденным после изучения теории.</p>
                    <button
                      type="button"
                      onClick={handleQuizSubmit}
                      disabled={savingQuiz}
                      className="btn-press rounded-md bg-[#e87d2e] px-4 py-2 text-sm font-semibold text-[#141618]"
                    >
                      Отметить урок пройденным
                    </button>
                  </div>
                ) : (
                  <>
                    {lesson.quiz.map((q, qi) => (
                      <div key={q.id} className="space-y-2.5">
                        <div className="text-sm font-medium text-[#f1f3f5]">
                          {qi + 1}. {q.question}
                        </div>
                        <div className="space-y-1.5">
                          {q.options.map((opt, oi) => {
                            const selected = answers[q.id] === oi;
                            const isCorrect = quizSubmitted && oi === q.correctIndex;
                            const isWrong = quizSubmitted && selected && oi !== q.correctIndex;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setAnswers((prev) => ({ ...prev, [q.id]: oi }))
                                }
                                className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                                  isCorrect
                                    ? "border-[#7aa846]/60 bg-[#7aa846]/15 text-[#d7efc0]"
                                    : isWrong
                                      ? "border-[#d6554e]/60 bg-[#d6554e]/15 text-[#f7b7b3]"
                                      : selected
                                        ? "border-[#e87d2e] bg-[#e87d2e]/15 text-[#f1f3f5]"
                                        : "border-white/[0.08] bg-[#181a1d] text-[#c6ccd4] hover:border-white/20"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <div className="text-xs text-[#9aa2ad]">{q.explanation}</div>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={handleQuizSubmit}
                      disabled={savingQuiz}
                      className="btn-press w-full rounded-md bg-[#e87d2e] px-4 py-2.5 text-sm font-semibold text-[#141618] hover:bg-[#f28e42]"
                    >
                      {savingQuiz ? "Сохранение..." : "Проверить ответы"}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* HOMEWORK / RENDER REVIEW TAB */}
            {tab === "homework" && (
              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                {user.plan !== "pro" ? (
                  <div className="rounded-lg border border-white/[0.1] bg-[#181a1d] p-5 text-center">
                    <Lock className="mx-auto h-7 w-7 text-[#e87d2e]" />
                    <h3 className="mt-3 font-display text-base font-bold text-[#f1f3f5]">
                      Проверка работ доступна на Pro
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#a7aeb8]">
                      Загружай скриншот вьюпорта (включая Wireframe) или финальный
                      рендер — AI Vision разберёт топологию, свет и даст план правок.
                    </p>
                    <Link
                      href="/app/billing"
                      className="btn-press mt-4 inline-block rounded-md bg-[#e87d2e] px-4 py-2 text-xs font-semibold text-[#141618] hover:bg-[#f28e42]"
                    >
                      Перейти на Pro
                    </Link>
                  </div>
                ) : (
                  <>
                    <form onSubmit={handleSubmitHomework} className="space-y-3">
                      <label className="block text-xs font-medium text-[#d8dee6]">
                        Загрузите рендер / скриншот вьюпорта (PNG/JPG до 1.5 МБ)
                      </label>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleHomeworkFile}
                        className="block w-full text-xs text-[#a7aeb8] file:mr-3 file:rounded file:border-0 file:bg-[#2a2e33] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#f1f3f5] hover:file:bg-[#343940]"
                      />
                      <input
                        type="url"
                        value={fileUrl.startsWith("data:") ? "" : fileUrl}
                        onChange={(e) => setFileUrl(e.target.value)}
                        placeholder="Или вставьте ссылку на изображение"
                        className="w-full rounded-md border border-white/[0.12] bg-[#141618] px-3 py-2 text-xs text-[#f1f3f5] placeholder:text-[#666e78]"
                      />
                      <textarea
                        rows={2}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="На что обратить внимание (сетка, фаски, свет)..."
                        className="w-full rounded-md border border-white/[0.12] bg-[#141618] px-3 py-2 text-xs text-[#f1f3f5] placeholder:text-[#666e78]"
                      />
                      {hwError && (
                        <div className="text-xs text-[#f2a7a2]">{hwError}</div>
                      )}
                      <button
                        type="submit"
                        disabled={submittingHw}
                        className="btn-press flex w-full items-center justify-center gap-2 rounded-md bg-[#e87d2e] px-4 py-2.5 text-sm font-semibold text-[#141618] disabled:opacity-60"
                      >
                        {submittingHw && <Loader2 className="h-4 w-4 animate-spin" />}
                        Отправить на AI-проверку
                      </button>
                    </form>

                    {submissions.length > 0 && (
                      <div className="space-y-4 border-t border-white/[0.08] pt-4">
                        <div className="text-xs font-medium text-[#959da8]">
                          История проверок
                        </div>
                        {submissions.map((sub) => (
                          <div
                            key={sub.id}
                            className="space-y-2.5 rounded-lg border border-white/[0.08] bg-[#181a1d] p-4"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#f1f3f5]">
                                Разбор от AI
                              </span>
                              {sub.score !== null && (
                                <span className="font-mono-key text-[#9ccc65]">
                                  Оценка: {sub.score}/100
                                </span>
                              )}
                            </div>
                            {sub.fileUrl && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={sub.fileUrl}
                                alt="Загруженный рендер"
                                className="max-h-40 w-full rounded border border-white/[0.08] object-cover"
                              />
                            )}
                            <div className="lesson-prose text-xs">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {sub.aiFeedbackMd}
                              </ReactMarkdown>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
