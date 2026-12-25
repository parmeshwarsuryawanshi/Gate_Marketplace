import { changeDb } from "@/lib/server/db";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";

export const runtime = "nodejs";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        method?: string;
        notes?: Record<string, string>;
      };
    };
  };
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";

  if (!webhookSecret) {
    return Response.json(
      { ok: false, message: "Razorpay webhook secret is not configured." },
      { status: 503 }
    );
  }

  const valid = verifyRazorpayWebhookSignature({
    rawBody,
    signature,
    webhookSecret,
  });
  if (!valid) {
    return Response.json({ ok: false, message: "Invalid Razorpay webhook signature." }, { status: 401 });
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return Response.json({ ok: false, message: "Malformed webhook JSON payload." }, { status: 400 });
  }

  const eventType = parsed.event || "payment.captured";
  const payment = parsed.payload?.payment?.entity;
  const paymentId = payment?.id || `wh_${Date.now()}`;
  const eventDedupId = request.headers.get("x-razorpay-event-id") || `${eventType}:${paymentId}`;

  const handledEvents = new Set([
    "payment.captured",
    "order.paid",
    "payment.failed",
    "refund.created",
    "refund.processed",
  ]);
  if (!handledEvents.has(eventType)) {
    return Response.json({ ok: true, ignored: true, eventType });
  }

  const res = await changeDb((db) => {
    db.razorpayWebhookEvents = db.razorpayWebhookEvents || [];
    if (db.razorpayWebhookEvents.includes(eventDedupId)) {
      return { ok: true, deduplicated: true, message: "Event already processed." };
    }

    db.razorpayWebhookEvents.push(eventDedupId);
    if (db.razorpayWebhookEvents.length > 5000) {
      db.razorpayWebhookEvents = db.razorpayWebhookEvents.slice(-5000);
    }
    const notes = payment?.notes || {};
    const amountPaise = Number(payment?.amount || 0);
    const planId = notes.planId;
    const itemId = notes.itemId;
    const bookingId = notes.bookingId;
    const orderId = payment?.order_id || "";
    const nowIso = new Date().toISOString();

    const matchedIntent = (db.paymentIntents || []).find(
      (pi) =>
        (notes.paymentIntentId && pi.id === notes.paymentIntentId) ||
        (orderId && pi.providerOrderId === orderId)
    );

    if (eventType === "payment.failed") {
      if (matchedIntent && matchedIntent.status === "created") {
        matchedIntent.status = "failed";
        matchedIntent.providerPaymentId = paymentId;
      }
      return { ok: true, message: `Recorded failed payment ${paymentId}` };
    }

    if (eventType === "refund.created" || eventType === "refund.processed") {
      if (planId && amountPaise > 0) {
        db.eventPayments = db.eventPayments || [];
        db.eventPayments.push({
          id: `pay_ref_${paymentId}`,
          planId,
          bookingId: bookingId || undefined,
          layoutItemId: itemId || undefined,
          amount: -Math.abs(amountPaise),
          mode: payment?.method === "card" ? "Card" : "UPI",
          reference: `REFUND-${paymentId}`,
          receivedAt: nowIso,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
      return { ok: true, message: `Processed ${eventType} for ${paymentId}` };
    }

    if (!matchedIntent || amountPaise < matchedIntent.expectedAmountPaise) {
      return {
        ok: false,
        message: "Webhook payment rejected: missing or underpaid PaymentIntent.",
      };
    }

    // Prevent double-crediting if client verify + booking action already consumed this intent
    const alreadyCredited =
      matchedIntent.status === "consumed" ||
      (db.eventPayments || []).some((p) => p.reference === paymentId || p.id === `pay_rzp_${paymentId}`);
    if (alreadyCredited) {
      return { ok: true, deduplicated: true, message: "Payment already credited via checkout." };
    }

    matchedIntent.status = "consumed";
    matchedIntent.providerPaymentId = paymentId;
    matchedIntent.verifiedAt = matchedIntent.verifiedAt || nowIso;
    matchedIntent.consumedAt = nowIso;

    if (planId && itemId) {
      const stall = (db.layoutItems || []).find((i) => i.id === itemId && i.planId === planId);
      if (stall) {
        stall.status = "booked";
        stall.holdExpiresAt = undefined;
        stall.heldBy = undefined;
        stall.paid = Math.min(stall.price || amountPaise, (stall.paid || 0) + amountPaise);
        stall.updatedAt = nowIso;
        matchedIntent.consumedById = stall.id;
      }
    }

    if (planId && bookingId) {
      const booking = (db.eventBookings || []).find((b) => b.id === bookingId && b.planId === planId);
      if (booking) {
        booking.paid = Math.min(booking.total, (booking.paid || 0) + amountPaise);
        booking.updatedAt = nowIso;
        matchedIntent.consumedById = booking.id;
      }
    }

    if (planId && amountPaise > 0) {
      db.eventPayments = db.eventPayments || [];
      db.eventPayments.push({
        id: `pay_rzp_${paymentId}`,
        planId,
        bookingId: bookingId || undefined,
        layoutItemId: itemId || undefined,
        amount: amountPaise,
        mode: payment?.method === "card" ? "Card" : "UPI",
        reference: paymentId,
        receivedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    return { ok: true, message: `Processed ${eventType} for ${paymentId}` };
  });

  return Response.json(res);
}
