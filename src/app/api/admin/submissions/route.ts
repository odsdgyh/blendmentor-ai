import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const reviewSchema = z.object({
  id: z.string().min(1),
  score: z.number().int().min(0).max(100),
  aiFeedbackMd: z.string().min(1),
  status: z.enum(["pending", "reviewed"]).default("reviewed"),
});

export async function PATCH(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  const updated = await prisma.submission.update({
    where: { id: parsed.data.id },
    data: {
      score: parsed.data.score,
      aiFeedbackMd: parsed.data.aiFeedbackMd,
      status: parsed.data.status,
    },
  });

  return NextResponse.json({ submission: updated });
}
