import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  DAILY_FREE_SECONDS,
  getDateKeyInTimezone,
} from "@/lib/limits";

/**
 * Scheduled hourly via vercel.json cron ("0 * * * *").
 * Resets Free users whose local calendar day has rolled past last_reset_at.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const expectedSecret = process.env.CRON_SECRET;

  if (
    expectedSecret &&
    authHeader !== `Bearer ${expectedSecret}` &&
    process.env.NODE_ENV === "production"
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const freeUsers = await prisma.user.findMany({
    where: { plan: "free" },
    select: {
      id: true,
      timezone: true,
      lastResetAt: true,
      dailySecondsRemaining: true,
    },
  });

  let resetCount = 0;
  for (const user of freeUsers) {
    const todayKey = getDateKeyInTimezone(now, user.timezone);
    const lastKey = getDateKeyInTimezone(user.lastResetAt, user.timezone);

    if (todayKey !== lastKey || user.dailySecondsRemaining < 0) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          dailySecondsRemaining: DAILY_FREE_SECONDS,
          lastResetAt: now,
        },
      });
      resetCount++;
    }
  }

  return NextResponse.json({
    ok: true,
    checked: freeUsers.length,
    resetCount,
    ranAt: now.toISOString(),
  });
}
