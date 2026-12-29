import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import {
  getDodoConfig,
  processDodoWebhookEvent,
  signWebhookPayload,
  verifyWebhookSignature,
  type DodoWebhookEvent,
} from "@/lib/dodo";

const demoSchema = z.object({
  sessionId: z.string().min(1),
  outcome: z.enum(["succeeded", "failed", "cancelled"]),
});

/**
 * Simulates Dodo Payments Sandbox webhook callback with real HMAC signing & verification.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = demoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid outcome" }, { status: 400 });
  }

  const eventType: DodoWebhookEvent["type"] =
    parsed.data.outcome === "succeeded"
      ? "payment.succeeded"
      : parsed.data.outcome === "failed"
        ? "payment.failed"
        : "subscription.cancelled";

  const payloadObj: DodoWebhookEvent = {
    type: eventType,
    data: {
      customer_id: `cus_demo_${user.id}`,
      subscription_id: `sub_demo_${user.id}`,
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      metadata: {
        user_id: user.id,
      },
    },
  };

  const raw = JSON.stringify(payloadObj);
  const { webhookSecret } = getDodoConfig();
  const sig = signWebhookPayload(raw, webhookSecret);
  if (!verifyWebhookSignature(raw, sig, webhookSecret)) {
    return NextResponse.json({ error: "Signature check failed" }, { status: 500 });
  }

  const result = await processDodoWebhookEvent(payloadObj);
  return NextResponse.json({
    ok: true,
    sessionId: parsed.data.sessionId,
    eventType,
    result,
  });
}
