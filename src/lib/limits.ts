import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const DAILY_FREE_SECONDS = 1200; // 20 minutes per SPEC

export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function getDateKeyInTimezone(date: Date, timeZone: string): string {
  const safeTz = isValidTimezone(timeZone) ? timeZone : "UTC";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getHourInTimezone(date: Date, timeZone: string): number {
  const safeTz = isValidTimezone(timeZone) ? timeZone : "UTC";
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const parsed = Number.parseInt(hourStr, 10);
  return Number.isNaN(parsed) ? 0 : parsed % 24;
}

export function secondsUntilMidnight(timeZone: string): number {
  const safeTz = isValidTimezone(timeZone) ? timeZone : "UTC";
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: safeTz,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const h = Number.parseInt(parts.find((p) => p.type === "hour")?.value ?? "0", 10) % 24;
  const m = Number.parseInt(parts.find((p) => p.type === "minute")?.value ?? "0", 10);
  const s = Number.parseInt(parts.find((p) => p.type === "second")?.value ?? "0", 10);
  const elapsed = h * 3600 + m * 60 + s;
  return Math.max(0, 86400 - elapsed);
}

/**
 * Lazy Reset per SPEC section 2.2:
 * Compares today's calendar date (in user's timezone) with last_reset_at.
 * If a new day started, immediately resets daily_seconds_remaining to 1200.
 */
export async function ensureDailyReset(user: User): Promise<User> {
  if (user.plan === "pro") return user;

  const now = new Date();
  const todayKey = getDateKeyInTimezone(now, user.timezone);
  const lastKey = getDateKeyInTimezone(user.lastResetAt, user.timezone);

  if (todayKey !== lastKey) {
    return prisma.user.update({
      where: { id: user.id },
      data: {
        dailySecondsRemaining: DAILY_FREE_SECONDS,
        lastResetAt: now,
      },
    });
  }

  return user;
}
