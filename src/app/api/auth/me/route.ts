import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { secondsUntilMidnight } from "@/lib/limits";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      plan: user.plan,
      timezone: user.timezone,
      dailySecondsRemaining: user.dailySecondsRemaining,
      secondsUntilMidnight: secondsUntilMidnight(user.timezone),
    },
  });
}
