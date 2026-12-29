"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CheckCircle2, CreditCard, Loader2, ShieldCheck, XCircle } from "lucide-react";

function DemoCheckoutContent() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get("session") || "cs_demo_local";
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const triggerOutcome = async (outcome: "succeeded" | "failed" | "cancelled") => {
    setError("");
    setLoading(outcome);
    try {
      const res = await fetch("/api/billing/demo-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, outcome }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error || "Ошибка симуляции webhook");
        setLoading(null);
        return;
      }

      if (outcome === "succeeded") {
        router.push("/app/billing?status=success");
      } else if (outcome === "failed") {
        router.push("/app/billing?status=failed");
      } else {
        router.push("/app/billing");
      }
      router.refresh();
    } catch {
      setError("Сетевая ошибка при вызове webhook");
      setLoading(null);
    }
  };

  return (
    <div className="viewport-grid flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#202327] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.5)] sm:p-8">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#f1f3f5]">
            <CreditCard className="h-4.5 w-4.5 text-[#e87d2e]" />
            Dodo Payments · Test Mode
          </div>
          <span className="font-mono-key rounded bg-[#2a2e33] px-2 py-0.5 text-[11px] text-[#f4a261]">
            Sandbox
          </span>
        </div>

        <div className="mt-5">
          <h1 className="font-display text-2xl font-bold text-[#f1f3f5]">
            BlendMentor AI Pro
          </h1>
          <p className="mt-1 text-sm text-[#a7aeb8]">
            Имитация тестовой страницы оплаты. Кнопка ниже отправляет настоящий
            HMAC-подписанный webhook в систему и мгновенно обновляет подписку.
          </p>
        </div>

        <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#16181a] p-4 text-sm">
          <div className="flex items-center justify-between text-[#a7aeb8]">
            <span>Сессия</span>
            <span className="font-mono-key text-xs text-[#d8dee6]">{sessionId}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[#f1f3f5]">
            <span>Сумма (тест)</span>
            <span className="font-display text-lg font-bold">$19.00 / мес</span>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-[#d6554e]/40 bg-[#d6554e]/12 px-3 py-2 text-xs text-[#f7b7b3]">
            {error}
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            disabled={loading !== null}
            onClick={() => triggerOutcome("succeeded")}
            className="btn-press flex w-full items-center justify-center gap-2 rounded-md bg-[#e87d2e] px-4 py-3 text-sm font-semibold text-[#141618] hover:bg-[#f28e42] disabled:opacity-60"
          >
            {loading === "succeeded" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Имитировать успешную оплату (payment.succeeded)
          </button>

          <button
            type="button"
            disabled={loading !== null}
            onClick={() => triggerOutcome("failed")}
            className="btn-press flex w-full items-center justify-center gap-2 rounded-md border border-[#d6554e]/35 bg-[#d6554e]/10 px-4 py-2.5 text-sm font-medium text-[#f2a7a2] hover:bg-[#d6554e]/20 disabled:opacity-60"
          >
            <XCircle className="h-4 w-4" />
            Имитировать отказ карты (payment.failed)
          </button>

          <button
            type="button"
            disabled={loading !== null}
            onClick={() => triggerOutcome("cancelled")}
            className="btn-press w-full rounded-md border border-white/[0.1] px-4 py-2 text-xs text-[#a7aeb8] hover:bg-[#262a2f]"
          >
            Отменить и вернуться на Free
          </button>
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-[#838b96]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#4d88c4]" />
            Подпись webhook-signature проверяется
          </span>
          <Link href="/app/billing" className="hover:text-[#f1f3f5]">
            Назад
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function DemoCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#17191b] text-sm text-[#a7aeb8]">
          Загрузка тестовой оплаты...
        </div>
      }
    >
      <DemoCheckoutContent />
    </Suspense>
  );
}
