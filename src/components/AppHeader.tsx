"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Clock, CreditCard, Infinity as InfinityIcon, LogOut, Shield } from "lucide-react";
import { formatTimer } from "@/lib/utils";

interface AppHeaderProps {
  user: {
    email: string;
    name?: string | null;
    role: "user" | "admin";
    plan: "free" | "pro";
    dailySecondsRemaining: number;
  };
  liveSeconds?: number;
}

export function AppHeader({ user, liveSeconds }: AppHeaderProps) {
  const router = useRouter();
  const displaySeconds = liveSeconds ?? user.dailySecondsRemaining;

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#1a1d20]/95 backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/app" className="flex items-center gap-2 text-[#f1f3f5]">
            <span className="flex h-7 w-7 items-center justify-center rounded border border-[#e87d2e]/40 bg-[#e87d2e]/15 text-[#e87d2e]">
              <Box className="h-4 w-4" />
            </span>
            <span className="font-display text-sm font-bold tracking-tight">
              BlendMentor AI
            </span>
          </Link>

          <nav className="hidden items-center gap-5 text-sm text-[#a7aeb8] sm:flex">
            <Link href="/app" className="hover:text-[#f1f3f5]">
              Уроки
            </Link>
            <Link href="/app/billing" className="flex items-center gap-1.5 hover:text-[#f1f3f5]">
              <CreditCard className="h-3.5 w-3.5" />
              Тариф
            </Link>
            {user.role === "admin" && (
              <Link
                href="/admin"
                className="flex items-center gap-1.5 text-[#e87d2e] hover:opacity-85"
              >
                <Shield className="h-3.5 w-3.5" />
                Админка
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user.plan === "pro" ? (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#e87d2e]/40 bg-[#e87d2e]/15 px-2.5 py-1 text-xs font-semibold text-[#f4a261]">
              <InfinityIcon className="h-3.5 w-3.5" />
              Pro · Безлимит
            </span>
          ) : (
            <Link
              href="/app/billing"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono-key text-xs font-medium ${
                displaySeconds <= 180
                  ? "border-[#d6554e]/50 bg-[#d6554e]/15 text-[#f2a7a2]"
                  : "border-white/[0.12] bg-[#24282d] text-[#d8dee6]"
              }`}
              title="Остаток времени практики с AI на сегодня"
            >
              <Clock className="h-3.5 w-3.5 text-[#e87d2e]" />
              {formatTimer(displaySeconds)}
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.1] text-[#a7aeb8] hover:bg-[#262a2f] hover:text-[#f1f3f5]"
            aria-label="Выйти из аккаунта"
            title="Выйти"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
