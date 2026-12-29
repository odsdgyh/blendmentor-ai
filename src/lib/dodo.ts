import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export interface DodoCheckoutResult {
  checkoutUrl: string;
  sessionId: string;
  mode: "live" | "test" | "demo";
}

export function getDodoConfig() {
  return {
    apiKey: process.env.DODO_API_KEY || "",
    environment: (process.env.DODO_ENVIRONMENT === "live" ? "live" : "test") as
      | "live"
      | "test",
    webhookSecret: process.env.DODO_WEBHOOK_SECRET || "demo_webhook_secret",
    productId: process.env.DODO_PRO_PRODUCT_ID || "",
    appUrl:
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"),
  };
}

export async function createDodoCheckoutSession(params: {
  userId: string;
  email: string;
  name?: string | null;
}): Promise<DodoCheckoutResult> {
  const cfg = getDodoConfig();
  const sessionId = `cs_demo_${crypto.randomBytes(10).toString("hex")}`;

  // If real Dodo API key & product ID are provided, call official Dodo Payments REST API
  if (cfg.apiKey && cfg.productId) {
    const baseUrl =
      cfg.environment === "live"
        ? "https://live.dodopayments.com"
        : "https://test.dodopayments.com";

    try {
      const response = await fetch(`${baseUrl}/checkouts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          product_cart: [{ product_id: cfg.productId, quantity: 1 }],
          customer: {
            email: params.email,
            name: params.name || params.email.split("@")[0],
          },
          return_url: `${cfg.appUrl}/app/billing?status=success`,
          metadata: {
            user_id: params.userId,
          },
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          checkout_url?: string;
          session_id?: string;
        };
        if (data.checkout_url) {
          return {
            checkoutUrl: data.checkout_url,
            sessionId: data.session_id || sessionId,
            mode: cfg.environment,
          };
        }
      }
    } catch {
      // Fall through cleanly to interactive Dodo Demo Sandbox
    }
  }

  return {
    checkoutUrl: `/billing/demo-checkout?session=${encodeURIComponent(sessionId)}`,
    sessionId,
    mode: "demo",
  };
}

export function signWebhookPayload(rawBody: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader) return false;
  const cleaned = signatureHeader.replace(/^sha256=/, "").trim();
  const expected = signWebhookPayload(rawBody, secret);
  try {
    return crypto.timingSafeEqual(
      Buffer.from(cleaned, "hex"),
      Buffer.from(expected, "hex")
    );
  } catch {
    return cleaned === expected;
  }
}

export interface DodoWebhookEvent {
  type:
    | "payment.succeeded"
    | "subscription.active"
    | "subscription.cancelled"
    | "subscription.expired"
    | "payment.failed";
  data?: {
    user_id?: string;
    customer_id?: string;
    subscription_id?: string;
    current_period_end?: string;
    metadata?: {
      user_id?: string;
    };
  };
}

export async function processDodoWebhookEvent(event: DodoWebhookEvent) {
  const userId = event.data?.metadata?.user_id || event.data?.user_id;
  if (!userId) {
    throw new Error("Missing user_id in webhook metadata");
  }

  await prisma.webhookEvent.create({
    data: {
      provider: "dodo",
      eventType: event.type,
      payload: JSON.stringify(event),
      status: "processed",
    },
  });

  const periodEnd = event.data?.current_period_end
    ? new Date(event.data.current_period_end)
    : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  if (event.type === "payment.succeeded" || event.type === "subscription.active") {
    await prisma.user.update({
      where: { id: userId },
      data: {
        plan: "pro",
      },
    });

    const subId = event.data?.subscription_id || `sub_dodo_${userId}`;
    await prisma.subscription.upsert({
      where: { dodoSubscriptionId: subId },
      update: {
        status: "active",
        dodoCustomerId: event.data?.customer_id || `cus_demo_${userId}`,
        currentPeriodEnd: periodEnd,
      },
      create: {
        userId,
        dodoCustomerId: event.data?.customer_id || `cus_demo_${userId}`,
        dodoSubscriptionId: subId,
        status: process.env.DODO_API_KEY ? "active" : "demo",
        currentPeriodEnd: periodEnd,
      },
    });
    return { plan: "pro", status: "active" };
  }

  if (event.type === "subscription.cancelled" || event.type === "subscription.expired") {
    await prisma.user.update({
      where: { id: userId },
      data: {
        plan: "free",
        dailySecondsRemaining: 1200,
        lastResetAt: new Date(),
      },
    });

    await prisma.subscription.updateMany({
      where: { userId },
      data: { status: "cancelled" },
    });
    return { plan: "free", status: "cancelled" };
  }

  if (event.type === "payment.failed") {
    await prisma.subscription.updateMany({
      where: { userId },
      data: { status: "past_due" },
    });
    return { plan: "unchanged", status: "past_due" };
  }

  return { plan: "unchanged", status: "ignored" };
}
