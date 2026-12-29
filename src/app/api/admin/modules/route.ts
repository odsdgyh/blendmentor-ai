import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const moduleSchema = z.object({
  id: z.string().optional(),
  orderIndex: z.number().int().min(1).max(50),
  title: z.string().min(2).max(160),
  description: z.string().min(2).max(600),
  requiredPlan: z.enum(["free", "pro"]),
});

export async function POST(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = moduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  }

  const created = await prisma.module.create({
    data: {
      orderIndex: parsed.data.orderIndex,
      title: parsed.data.title,
      description: parsed.data.description,
      requiredPlan: parsed.data.requiredPlan,
    },
  });

  return NextResponse.json({ module: created });
}

export async function PATCH(req: NextRequest) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = moduleSchema.extend({ id: z.string().min(1) }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  const updated = await prisma.module.update({
    where: { id: parsed.data.id },
    data: {
      orderIndex: parsed.data.orderIndex,
      title: parsed.data.title,
      description: parsed.data.description,
      requiredPlan: parsed.data.requiredPlan,
    },
  });

  return NextResponse.json({ module: updated });
}
