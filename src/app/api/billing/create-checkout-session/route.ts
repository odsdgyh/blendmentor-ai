import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createDodoCheckoutSession } from "@/lib/dodo";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const session = await createDodoCheckoutSession({
    userId: user.id,
    email: user.email,
    name: user.name,
  });

  return NextResponse.json(session);
}
