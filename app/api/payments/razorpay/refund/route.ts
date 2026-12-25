import { createRazorpayRefund } from "@/lib/payments/razorpay";
import { changeDb, readDb } from "@/lib/server/db";
import { assertSameOrigin, checkRateLimit, clientIpFromRequest } from "@/lib/server/rate-limit";
import { currentUser } from "@/lib/server/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return Response.json({ ok: false, message: "Forbidden origin." }, { status: 403 });
  }
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`rzp_refund:${ip}`, { limit: 15, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json({ ok: false, message: "Too many refund requests. Retry shortly." }, { status: 429 });
  }

  const user = await currentUser();
  if (!user || (user.role !== "host" && user.role !== "admin")) {
    return Response.json({ ok: false, message: "Host or Admin role required to issue refunds." }, { status: user ? 403 : 401 });
  }

  try {
    const body = (await request.json()) as {
      planId?: string;
      paymentId?: string;
      amountPaise?: number;
      layoutItemId?: string;
      bookingId?: string;
      reason?: string;
    };

    const planId = String(body.planId || "").trim();
    const paymentId = String(body.paymentId || "").trim();
    const amountPaise = Math.round(Number(body.amountPaise || 0));
    if (!planId || !paymentId || !Number.isFinite(amountPaise) || amountPaise <= 0) {
      return Response.json({ ok: false, message: "planId, paymentId, and positive amountPaise are required." }, { status: 400 });
    }

    const db = await readDb();
    const plan = (db.eventPlans ?? []).find((p) => p.id === planId);
    if (!plan) {
      return Response.json({ ok: false, message: "Event plan not found." }, { status: 404 });
    }
    if (user.role !== "admin" && plan.ownerId !== user.id) {
      return Response.json({ ok: false, message: "You do not own this event plan." }, { status: 403 });
    }

    const refund = await createRazorpayRefund({
      paymentId,
      amountPaise,
      notes: {
        planId,
        ...(body.layoutItemId ? { itemId: body.layoutItemId } : {}),
        ...(body.bookingId ? { bookingId: body.bookingId } : {}),
        reason: String(body.reason || "Organizer refund"),
      },
    });

    await changeDb((mutDb) => {
      const nowIso = new Date().toISOString();
      mutDb.eventPayments = mutDb.eventPayments || [];
      mutDb.eventPayments.push({
        id: `pay_ref_${refund.refundId}`,
        planId,
        bookingId: body.bookingId || undefined,
        layoutItemId: body.layoutItemId || undefined,
        amount: -Math.abs(refund.amountPaise),
        mode: "UPI",
        reference: refund.refundId,
        receivedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      if (body.layoutItemId) {
        const stall = (mutDb.layoutItems || []).find((i) => i.id === body.layoutItemId && i.planId === planId);
        if (stall) {
          stall.paid = Math.max(0, (stall.paid || 0) - refund.amountPaise);
          stall.updatedAt = nowIso;
        }
      }
      if (body.bookingId) {
        const booking = (mutDb.eventBookings || []).find((b) => b.id === body.bookingId && b.planId === planId);
        if (booking) {
          booking.paid = Math.max(0, (booking.paid || 0) - refund.amountPaise);
          booking.updatedAt = nowIso;
        }
      }
      return true;
    });

    return Response.json({ ok: true, refund });
  } catch (err) {
    return Response.json(
      { ok: false, message: err instanceof Error ? err.message : "Refund failed." },
      { status: 500 }
    );
  }
}
