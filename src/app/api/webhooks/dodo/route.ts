import { NextRequest, NextResponse } from "next/server";
import {
  getDodoConfig,
  processDodoWebhookEvent,
  signWebhookPayload,
  verifyWebhookSignature,
  type DodoWebhookEvent,
} from "@/lib/dodo";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("webhook-signature");
  const { webhookSecret } = getDodoConfig();

  // Verify HMAC cryptographic signature per SPEC 3.1
  if (signature && !verifyWebhookSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }
  if (!signature && process.env.DODO_API_KEY && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Missing webhook signature" }, { status: 401 });
  }

  try {
    const event = JSON.parse(rawBody) as DodoWebhookEvent;
    const result = await processDodoWebhookEvent(event);
    return NextResponse.json({ received: true, result });
  } catch (err) {
    console.error("Dodo webhook error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 400 });
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    webhook: "Dodo Payments webhook endpoint ready",
    sampleHeader: "webhook-signature: sha256=<hmac>",
    hasSignatureHelper: typeof signWebhookPayload === "function",
  });
}
