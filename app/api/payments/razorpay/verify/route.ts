import { verifyRazorpayCheckoutSignature } from "@/lib/payments/razorpay";
import { changeDb } from "@/lib/server/db";
import { assertSameOrigin, checkRateLimit, clientIpFromRequest } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return Response.json({ ok: false, verified: false, message: "Forbidden origin." }, { status: 403 });
  }
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`rzp_verify:${ip}`, { limit: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json(
      { ok: false, verified: false, message: "Too many verification attempts. Retry shortly." },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      mode?: "live" | "sandbox";
      orderId?: string;
      paymentId?: string;
      signature?: string;
      paymentIntentId?: string;
    };

    const secret = process.env.RAZORPAY_KEY_SECRET || "";
    const orderId = body.orderId || "";
    const paymentId = body.paymentId || "";

    if (!secret) {
      if (process.env.NODE_ENV === "production") {
        return Response.json(
          { ok: false, verified: false, message: "Razorpay live keys are not configured." },
          { status: 503 }
        );
      }
      if (!orderId.startsWith("order_sandbox_") || !paymentId.trim()) {
        return Response.json(
          { ok: false, verified: false, message: "Invalid sandbox order or payment reference." },
          { status: 400 }
        );
      }

      const result = await changeDb((db) => {
        const intent = (db.paymentIntents ?? []).find(
          (pi) =>
            (body.paymentIntentId && pi.id === body.paymentIntentId) ||
            (orderId && pi.providerOrderId === orderId)
        );
        if (!intent) {
          return { ok: false as const, message: "Payment intent not found." };
        }
        if (intent.status === "consumed") {
          return { ok: false as const, message: "Payment intent already consumed." };
        }
        intent.status = "paid";
        intent.providerPaymentId = paymentId;
        intent.verifiedAt = new Date().toISOString();
        return { ok: true as const, id: intent.id };
      });
      if (!result.ok) {
        return Response.json({ ok: false, verified: false, message: result.message }, { status: 400 });
      }

      return Response.json({
        ok: true,
        verified: true,
        mode: "sandbox",
        orderId,
        paymentId,
        paymentIntentId: result.id,
      });
    }

    const valid = verifyRazorpayCheckoutSignature({
      orderId,
      paymentId,
      signature: body.signature || "",
      secret,
    });

    if (!valid) {
      return Response.json(
        { ok: false, verified: false, message: "Invalid Razorpay payment signature." },
        { status: 400 }
      );
    }

    const result = await changeDb((db) => {
      const intent = (db.paymentIntents ?? []).find(
        (pi) =>
          (body.paymentIntentId && pi.id === body.paymentIntentId) ||
          (orderId && pi.providerOrderId === orderId)
      );
      if (!intent) {
        return { ok: false as const, message: "Payment intent not found." };
      }
      if (intent.status === "consumed") {
        return { ok: false as const, message: "Payment intent already consumed." };
      }
      intent.status = "paid";
      intent.providerPaymentId = paymentId;
      intent.verifiedAt = new Date().toISOString();
      return { ok: true as const, id: intent.id };
    });
    if (!result.ok) {
      return Response.json({ ok: false, verified: false, message: result.message }, { status: 400 });
    }

    return Response.json({
      ok: true,
      verified: true,
      mode: "live",
      orderId,
      paymentId,
      paymentIntentId: result.id,
    });
  } catch (err) {
    return Response.json(
      { ok: false, message: err instanceof Error ? err.message : "Payment verification failed." },
      { status: 500 }
    );
  }
}
