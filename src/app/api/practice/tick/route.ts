import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { secondsUntilMidnight } from "@/lib/limits";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  if (user.plan === "pro") {
    return NextResponse.json({
      plan: "pro",
      dailySecondsRemaining: null,
      limitReached: false,
      secondsUntilMidnight: 0,
    });
  }

  let delta = 10;
  try {
    const body = (await req.json()) as { seconds?: number };
    if (typeof body.seconds === "number" && Number.isFinite(body.seconds)) {
      delta = Math.max(1, Math.min(30, Math.round(body.seconds)));
    }
  } catch {
    // Use default 10s
  }

  const nextRemaining = Math.max(0, user.dailySecondsRemaining - delta);
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { dailySecondsRemaining: nextRemaining },
  });

  return NextResponse.json({
    plan: updated.plan,
    dailySecondsRemaining: updated.dailySecondsRemaining,
    limitReached: updated.dailySecondsRemaining === 0,
    secondsUntilMidnight: secondsUntilMidnight(updated.timezone),
  });
}
