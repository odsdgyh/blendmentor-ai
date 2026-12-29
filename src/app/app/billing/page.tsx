import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AppHeader } from "@/components/AppHeader";
import { BillingClient } from "@/components/BillingClient";

export const dynamic = "force-dynamic";

export default async function BillingPage(context: {
  searchParams: Promise<{ status?: string; reason?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await context.searchParams;
  const sub = await prisma.subscription.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen bg-[#17191b]">
      <AppHeader user={user} />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#f1f3f5]">
          Тариф и оплата
        </h1>
        <p className="mt-2 text-sm text-[#a7aeb8]">
          Биллинг работает через Dodo Payments в режиме Sandbox / Demo.
        </p>

        {params.status === "success" && (
          <div className="mt-5 rounded-lg border border-[#7aa846]/40 bg-[#7aa846]/12 px-4 py-3 text-sm text-[#d7efc0]">
            Оплата подтверждена через webhook — тариф Pro активирован.
          </div>
        )}
        {params.status === "failed" && (
          <div className="mt-5 rounded-lg border border-[#d6554e]/40 bg-[#d6554e]/12 px-4 py-3 text-sm text-[#f7b7b3]">
            Тестовый платёж отклонён (событие payment.failed зафиксировано).
          </div>
        )}
        {params.reason === "locked" && (
          <div className="mt-5 rounded-lg border border-[#e87d2e]/40 bg-[#e87d2e]/12 px-4 py-3 text-sm text-[#f4a261]">
            Этот урок относится к продвинутым этапам 2–5. Оформите Pro, чтобы открыть его.
          </div>
        )}

        <div className="mt-8">
          <BillingClient plan={user.plan} subscriptionStatus={sub?.status} />
        </div>
      </main>
    </div>
  );
}
