"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2, ShieldCheck, Sparkles } from "lucide-react";

interface BillingClientProps {
  plan: "free" | "pro";
  subscriptionStatus?: string;
}

export function BillingClient({ plan, subscriptionStatus }: BillingClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleUpgrade = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/billing/create-checkout-session", {
        method: "POST",
      });
      const data = (await res.json()) as { checkoutUrl?: string; error?: string };
      if (!res.ok || !data.checkoutUrl) {
        setError(data.error || "Не удалось создать сессию оплаты");
        setLoading(false);
        return;
      }

      if (data.checkoutUrl.startsWith("http")) {
        window.location.href = data.checkoutUrl;
      } else {
        router.push(data.checkoutUrl);
      }
    } catch {
      setError("Ошибка соединения с биллингом");
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Free Plan */}
      <div className="rounded-xl border border-white/[0.1] bg-[#202327] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#f1f3f5]">Free</h2>
          {plan === "free" && (
            <span className="rounded bg-white/[0.08] px-2.5 py-0.5 text-xs font-medium text-[#d8dee6]">
              Текущий тариф
            </span>
          )}
        </div>
        <div className="mt-2 font-display text-3xl font-bold text-[#f1f3f5]">
          $0 <span className="text-sm font-normal text-[#8d96a2]">/ мес</span>
        </div>

        <ul className="mt-6 space-y-2.5 text-sm text-[#a7aeb8]">
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#9ccc65]" /> 20 минут практики с AI в день (сброс в 00:00)
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#9ccc65]" /> Интерфейс и основы
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#9ccc65]" /> Полигональное моделирование (1–2 функции)
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#9ccc65]" /> Материалы: базовый Principled BSDF
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#9ccc65]" /> Скульптинг: обзор направления
          </li>
        </ul>
      </div>

      {/* Pro Plan */}
      <div className="rounded-xl border border-[#e87d2e]/45 bg-[#202327] p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#f1f3f5]">
            <Sparkles className="h-4.5 w-4.5 text-[#e87d2e]" />
            Pro
          </h2>
          {plan === "pro" && (
            <span className="rounded bg-[#e87d2e]/20 px-2.5 py-0.5 text-xs font-semibold text-[#f4a261]">
              Активен {subscriptionStatus ? `(${subscriptionStatus})` : ""}
            </span>
          )}
        </div>
        <div className="mt-2 font-display text-3xl font-bold text-[#f1f3f5]">
          $19 <span className="text-sm font-normal text-[#8d96a2]">/ мес</span>
        </div>

        <ul className="mt-6 space-y-2.5 text-sm text-[#dce1e7]">
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#e87d2e]" /> Безлимитное время с AI-наставником
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#e87d2e]" /> Моделирование: Alt + E, Bevel, топология, модификаторы
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#e87d2e]" /> Материалы: связки нод, логика работы, UV
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#e87d2e]" /> Скульптинг: кисти, Remesh и ретопология
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#e87d2e]" /> Geometry Nodes, симуляции, Eevee/Cycles и проверка ДЗ
          </li>
        </ul>

        {error && <div className="mt-4 text-xs text-[#f2a7a2]">{error}</div>}

        <button
          type="button"
          onClick={handleUpgrade}
          disabled={loading}
          className="btn-press mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#e87d2e] px-5 py-2.5 text-sm font-semibold text-[#141618] hover:bg-[#f28e42] disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {plan === "pro" ? "Продлить / протестировать Dodo Demo" : "Перейти на Pro (Dodo Demo)"}
        </button>

        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#8d96a2]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#4d88c4]" />
          Dodo Payments Test Mode — реальные деньги не списываются
        </div>
      </div>
    </div>
  );
}
