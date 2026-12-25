import { randomUUID } from "node:crypto";
import { calculateOfferDiscount } from "@/lib/event-planner/calculations";
import { createRazorpayOrder } from "@/lib/payments/razorpay";
import { changeDb, readDb } from "@/lib/server/db";
import { assertSameOrigin, checkRateLimit, clientIpFromRequest } from "@/lib/server/rate-limit";
import type { PaymentIntent } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return Response.json({ ok: false, message: "Forbidden origin." }, { status: 403 });
  }
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`rzp_order:${ip}`, { limit: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json({ ok: false, message: "Too many payment attempts. Retry shortly." }, { status: 429 });
  }

  try {
    const body = (await request.json()) as {
      amountPaise?: number;
      currency?: string;
      receipt?: string;
      kind?: "stall" | "stall_balance" | "ticket" | "order";
      notes?: Record<string, string>;
    };

    const notes = body.notes || {};
    const kind = body.kind || "stall";
    let expectedAmountPaise = Math.round(Number(body.amountPaise || 0));
    let organizationId = "org_platform";
    let targetType: PaymentIntent["targetType"] =
      kind === "stall_balance"
        ? "stall_balance"
        : kind === "ticket"
          ? "ticket_booking"
          : kind === "order"
            ? "shop_order"
            : "stall_booking";
    let targetId = notes.itemId || notes.passId || notes.orderId || notes.planId || "generic";

    // Server-side authoritative pricing lookup to prevent client amount tampering
    const db = await readDb();
    if (kind === "stall" || kind === "stall_balance") {
      const plan = (db.eventPlans ?? []).find((p) => p.id === notes.planId);
      const item = (db.layoutItems ?? []).find((i) => i.id === notes.itemId && i.planId === notes.planId);
      if (!plan || !item) {
        return Response.json({ ok: false, message: "Stall or event plan not found." }, { status: 404 });
      }
      if (plan.orgId) organizationId = plan.orgId;
      targetId = item.id;
      const fullPrice = Math.max(0, item.price || 0);
      const alreadyPaid = Math.max(0, item.paid || 0);
      const remaining = Math.max(0, fullPrice - alreadyPaid);
      if (kind === "stall_balance") {
        expectedAmountPaise = remaining;
      } else {
        const minDeposit = Math.round((fullPrice * 30) / 100);
        expectedAmountPaise = Math.max(minDeposit, Math.min(fullPrice, expectedAmountPaise || fullPrice));
      }
    } else if (kind === "ticket") {
      const plan = (db.eventPlans ?? []).find((p) => p.id === notes.planId);
      const pass = (db.eventPasses ?? []).find((p) => p.id === notes.passId && p.planId === notes.planId);
      if (!plan || !pass) {
        return Response.json({ ok: false, message: "Event pass tier not found." }, { status: 404 });
      }
      if (plan.orgId) organizationId = plan.orgId;
      targetId = pass.id;
      const qty = Math.max(1, Math.floor(Number(notes.quantity || 1)));
      const subtotal = Math.max(0, pass.price * qty);
      let discount = 0;
      if (notes.offerCode) {
        const code = notes.offerCode.trim().toUpperCase();
        const offer = (db.eventOffers ?? []).find((o) => o.planId === plan.id && o.code === code);
        if (offer) {
          const discRes = calculateOfferDiscount(subtotal, offer, pass.id);
          if (discRes.valid) discount = discRes.discountPaise;
        }
      }
      expectedAmountPaise = Math.max(0, subtotal - discount);
    } else if (kind === "order") {
      const shopOrder = (db.orders ?? []).find((o) => o.id === notes.orderId);
      if (!shopOrder) {
        return Response.json({ ok: false, message: "Shop order not found." }, { status: 404 });
      }
      const shop = (db.shops ?? []).find((s) => s.id === shopOrder.shopId);
      if (shop?.organizationId) organizationId = shop.organizationId;
      targetId = shopOrder.id;
      expectedAmountPaise = Math.max(0, Math.round(shopOrder.total * 100));
    }

    if (!Number.isFinite(expectedAmountPaise) || expectedAmountPaise <= 0) {
      return Response.json(
        { ok: false, message: "amountPaise must be greater than 0." },
        { status: 400 }
      );
    }

    const receipt = (body.receipt || `${kind}_${Date.now()}`).slice(0, 40);
    const order = await createRazorpayOrder({
      amountPaise: expectedAmountPaise,
      currency: body.currency || "INR",
      receipt,
      notes: {
        kind,
        ...notes,
      },
    });

    const intentId = `pi_${randomUUID().slice(0, 12)}`;
    await changeDb((mutDb) => {
      mutDb.paymentIntents ??= [];
      mutDb.paymentIntents.push({
        id: intentId,
        organizationId,
        targetType,
        targetId,
        expectedAmountPaise,
        currency: "INR",
        provider: order.mode === "live" ? "razorpay" : "manual",
        providerOrderId: order.id,
        status: "created",
        createdAt: new Date().toISOString(),
      });
      return true;
    });

    return Response.json({ ok: true, order, paymentIntentId: intentId });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to initialize Razorpay order.";
    return Response.json({ ok: false, message: msg }, { status: 500 });
  }
}
