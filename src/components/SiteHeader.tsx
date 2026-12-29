"use client";

import Link from "next/link";
import { Box, Menu, X } from "lucide-react";
import { useState } from "react";

interface SiteHeaderProps {
  user?: {
    email: string;
    name?: string | null;
    role: "user" | "admin";
    plan: "free" | "pro";
  } | null;
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#17191b]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[#f1f3f5] transition-opacity hover:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e87d2e]/40 bg-[#e87d2e]/15 text-[#e87d2e]">
            <Box className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="font-display text-base font-bold tracking-tight">
            BlendMentor AI
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm text-[#a7aeb8] md:flex">
          <Link href="/#program" className="transition-colors hover:text-[#f1f3f5]">
            Программа
          </Link>
          <Link href="/#workspace" className="transition-colors hover:text-[#f1f3f5]">
            Как устроено
          </Link>
          <Link href="/#pricing" className="transition-colors hover:text-[#f1f3f5]">
            Тарифы
          </Link>
          {user?.role === "admin" && (
            <Link
              href="/admin"
              className="text-[#e87d2e] transition-opacity hover:opacity-85"
            >
              Админка
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                href="/app"
                className="btn-press rounded-md border border-white/[0.14] bg-[#24282d] px-4 py-2 text-sm font-medium text-[#f1f3f5] hover:border-white/25 hover:bg-[#2c3138]"
              >
                Открыть кабинет
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-2 text-sm font-medium text-[#a7aeb8] transition-colors hover:text-[#f1f3f5]"
              >
                Войти
              </Link>
              <Link
                href="/register"
                className="btn-press rounded-md bg-[#e87d2e] px-4 py-2 text-sm font-semibold text-[#141618] hover:bg-[#f28e42]"
              >
                Начать бесплатно
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-md border border-white/[0.1] text-[#f1f3f5] md:hidden"
          aria-label="Открыть меню"
          aria-expanded={open}
        >
          {open ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/[0.08] bg-[#1c1f23] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm text-[#a7aeb8]">
            <Link href="/#program" onClick={() => setOpen(false)} className="py-1 hover:text-white">
              Программа
            </Link>
            <Link href="/#workspace" onClick={() => setOpen(false)} className="py-1 hover:text-white">
              Как устроено
            </Link>
            <Link href="/#pricing" onClick={() => setOpen(false)} className="py-1 hover:text-white">
              Тарифы
            </Link>
            {user?.role === "admin" && (
              <Link href="/admin" onClick={() => setOpen(false)} className="py-1 text-[#e87d2e]">
                Админка
              </Link>
            )}
            <div className="mt-2 flex flex-col gap-2 border-t border-white/[0.08] pt-3">
              {user ? (
                <Link
                  href="/app"
                  onClick={() => setOpen(false)}
                  className="rounded-md bg-[#e87d2e] px-4 py-2.5 text-center font-semibold text-[#141618]"
                >
                  Открыть кабинет
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="rounded-md border border-white/[0.12] px-4 py-2.5 text-center text-[#f1f3f5]"
                  >
                    Войти
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="rounded-md bg-[#e87d2e] px-4 py-2.5 text-center font-semibold text-[#141618]"
                  >
                    Начать бесплатно
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
