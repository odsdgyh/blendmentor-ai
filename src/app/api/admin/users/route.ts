import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { DAILY_FREE_SECONDS } from "@/lib/limits";

const updateUserSchema = z.object({
  userId: z.string().min(1),
  plan: z.enum(["free", "pro"]).optional(),
  role: z.enum(["user", "admin"]).optional(),
  resetTimer: z.boolean().optional(),
});

export async function GET() {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      plan: true,
      timezone: true,
      dailySecondsRemaining: true,
      lastResetAt: true,
      createdAt: true,
      _count: {
        select: {
          progress: true,
          submissions: true,
          chatMessages: true,
        },
      },
    },
  });

  return NextResponse.json({ users });
}

export async function PATCH(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const data: {
    plan?: "free" | "pro";
    role?: "user" | "admin";
    dailySecondsRemaining?: number;
    lastResetAt?: Date;
  } = {};

  if (parsed.data.plan) data.plan = parsed.data.plan;
  if (parsed.data.role) data.role = parsed.data.role;
  if (parsed.data.resetTimer) {
    data.dailySecondsRemaining = DAILY_FREE_SECONDS;
    data.lastResetAt = new Date();
  }

  const updated = await prisma.user.update({
    where: { id: parsed.data.userId },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      plan: true,
      dailySecondsRemaining: true,
    },
  });

  return NextResponse.json({ user: updated });
}
