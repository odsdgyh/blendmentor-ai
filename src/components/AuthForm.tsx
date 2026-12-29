"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Box, Loader2 } from "lucide-react";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) setTimezone(detected);
    } catch {
      // Keep UTC
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { email, name, password, timezone };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string; user?: { role?: string } };
      if (!res.ok) {
        setError(data.error || "Ошибка авторизации");
        setLoading(false);
        return;
      }

      if (data.user?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/app");
      }
      router.refresh();
    } catch {
      setError("Не удалось связаться с сервером");
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  };

  return (
    <div className="viewport-grid flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-white/[0.1] bg-[#202327] p-7 shadow-[0_24px_70px_rgba(0,0,0,0.45)] sm:p-8">
        <Link href="/" className="mb-7 inline-flex items-center gap-2.5 text-[#f1f3f5]">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e87d2e]/40 bg-[#e87d2e]/15 text-[#e87d2e]">
            <Box className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="font-display text-base font-bold">BlendMentor AI</span>
        </Link>

        <h1 className="font-display text-2xl font-bold tracking-tight text-[#f1f3f5]">
          {mode === "login" ? "Вход в кабинет" : "Создать аккаунт"}
        </h1>
        <p className="mt-1.5 text-sm text-[#a7aeb8]">
          {mode === "login"
            ? "Продолжи практику в Blender с того же урока."
            : "Получи 5 бесплатных уроков и 20 минут практики с AI каждый день."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-[#c6ccd4]">
                Имя
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Как к тебе обращаться"
                className="w-full rounded-md border border-white/[0.12] bg-[#141618] px-3.5 py-2.5 text-sm text-[#f1f3f5] placeholder:text-[#666e78] focus:border-[#e87d2e] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#c6ccd4]">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="name@example.com"
              className="w-full rounded-md border border-white/[0.12] bg-[#141618] px-3.5 py-2.5 text-sm text-[#f1f3f5] placeholder:text-[#666e78] focus:border-[#e87d2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-[#c6ccd4]">
              Пароль
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="Минимум 6 символов"
              className="w-full rounded-md border border-white/[0.12] bg-[#141618] px-3.5 py-2.5 text-sm text-[#f1f3f5] placeholder:text-[#666e78] focus:border-[#e87d2e] focus:outline-none"
            />
          </div>

          {mode === "register" && (
            <div className="rounded-md border border-white/[0.08] bg-[#181b1e] px-3 py-2 text-xs text-[#959da8]">
              Часовой пояс для сброса лимита в 00:00:{" "}
              <span className="font-mono-key text-[#d8dee6]">{timezone}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-md border border-[#d6554e]/40 bg-[#d6554e]/12 px-3.5 py-2.5 text-xs text-[#f2a7a2]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-press flex w-full items-center justify-center gap-2 rounded-md bg-[#e87d2e] px-4 py-2.5 text-sm font-semibold text-[#141618] hover:bg-[#f28e42] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login" ? "Войти" : "Создать бесплатный аккаунт"}
          </button>
        </form>

        {mode === "login" && (
          <div className="mt-5 rounded-md border border-white/[0.08] bg-[#181a1d] p-3 text-xs text-[#9aa2ad]">
            <div className="mb-2 font-medium text-[#d8dee6]">Тестовые аккаунты (Demo):</div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => fillDemo("student@blendmentor.ai", "demo1234")}
                className="rounded border border-white/[0.1] bg-[#24282d] px-2.5 py-1 hover:border-[#e87d2e]"
              >
                Free ученик
              </button>
              <button
                type="button"
                onClick={() => fillDemo("pro@blendmentor.ai", "pro1234")}
                className="rounded border border-white/[0.1] bg-[#24282d] px-2.5 py-1 hover:border-[#e87d2e]"
              >
                Pro ученик
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin@blendmentor.ai", "admin1234")}
                className="rounded border border-white/[0.1] bg-[#24282d] px-2.5 py-1 hover:border-[#e87d2e]"
              >
                Админ
              </button>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-[#9aa2ad]">
          {mode === "login" ? (
            <>
              Нет аккаунта?{" "}
              <Link href="/register" className="font-medium text-[#e87d2e] hover:underline">
                Зарегистрироваться
              </Link>
            </>
          ) : (
            <>
              Уже есть аккаунт?{" "}
              <Link href="/login" className="font-medium text-[#e87d2e] hover:underline">
                Войти
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
