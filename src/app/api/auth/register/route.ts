import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  hashPassword,
  setSessionCookie,
} from "@/lib/auth";
import { DAILY_FREE_SECONDS, isValidTimezone } from "@/lib/limits";

const registerSchema = z.object({
  email: z.string().email("Введите корректный email"),
  name: z.string().min(2, "Имя должно быть не короче 2 символов").max(80).optional(),
  password: z.string().min(6, "Пароль должен быть не короче 6 символов"),
  timezone: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Проверьте поля формы" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Аккаунт с таким email уже существует" },
        { status: 409 }
      );
    }

    const tz =
      parsed.data.timezone && isValidTimezone(parsed.data.timezone)
        ? parsed.data.timezone
        : "UTC";

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email,
        name: parsed.data.name?.trim() || email.split("@")[0],
        passwordHash,
        role: "user",
        plan: "free",
        timezone: tz,
        dailySecondsRemaining: DAILY_FREE_SECONDS,
        lastResetAt: new Date(),
      },
    });

    const token = await createSessionToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        plan: user.plan,
        timezone: user.timezone,
        dailySecondsRemaining: user.dailySecondsRemaining,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Не удалось создать аккаунт" },
      { status: 500 }
    );
  }
}
