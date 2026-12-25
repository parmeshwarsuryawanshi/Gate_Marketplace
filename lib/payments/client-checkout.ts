"use client";

export interface RazorpayClientPaymentOptions {
  kind: "stall" | "stall_balance" | "ticket" | "order";
  amountPaise: number;
  receipt: string;
  title: string;
  description: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
}

export interface RazorpayClientPaymentResult {
  ok: boolean;
  cancelled?: boolean;
  mode: "live" | "sandbox";
  orderId: string;
  paymentId: string;
  paymentIntentId?: string;
  error?: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

async function ensureRazorpayScriptLoaded(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Initializes a Razorpay Order on `/api/payments/razorpay/order`, launches the native
 * Checkout modal when live keys are configured (or completes cleanly in sandbox mode),
 * and cryptographically verifies the signature on `/api/payments/razorpay/verify`.
 */
export async function executeRazorpayPayment(
  opts: RazorpayClientPaymentOptions
): Promise<RazorpayClientPaymentResult> {
  const ordRes = await fetch("/api/payments/razorpay/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: opts.kind,
      amountPaise: opts.amountPaise,
      receipt: opts.receipt,
      notes: opts.notes || {},
    }),
  });

  const ordJson = (await ordRes.json()) as {
    ok?: boolean;
    message?: string;
    paymentIntentId?: string;
    order?: {
      mode: "live" | "sandbox";
      id: string;
      amount: number;
      currency: string;
      keyId: string | null;
    };
  };

  if (!ordRes.ok || !ordJson.ok || !ordJson.order) {
    return {
      ok: false,
      mode: "sandbox",
      orderId: "",
      paymentId: "",
      error: ordJson.message || "Could not create payment order.",
    };
  }

  const order = ordJson.order;
  const paymentIntentId = ordJson.paymentIntentId;

  // Local development / zero-credentials sandbox mode verifies paymentIntent on server too
  if (order.mode === "sandbox" || !order.keyId) {
    const sandboxPaymentId = `pay_sandbox_${Date.now().toString(36)}`;
    const verRes = await fetch("/api/payments/razorpay/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "sandbox",
        orderId: order.id,
        paymentId: sandboxPaymentId,
        paymentIntentId,
      }),
    });
    const verJson = (await verRes.json()) as { ok?: boolean; paymentIntentId?: string; message?: string };
    if (!verRes.ok || !verJson.ok) {
      return {
        ok: false,
        mode: "sandbox",
        orderId: order.id,
        paymentId: sandboxPaymentId,
        error: verJson.message || "Sandbox payment intent verification failed.",
      };
    }
    return {
      ok: true,
      mode: "sandbox",
      orderId: order.id,
      paymentId: sandboxPaymentId,
      paymentIntentId: verJson.paymentIntentId || paymentIntentId,
    };
  }

  const loaded = await ensureRazorpayScriptLoaded();
  if (!loaded || !window.Razorpay) {
    return {
      ok: false,
      mode: "live",
      orderId: order.id,
      paymentId: "",
      error: "Failed to load Razorpay Checkout SDK. Check network connection.",
    };
  }

  return new Promise((resolve) => {
    const rzp = new window.Razorpay!({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: opts.title,
      description: opts.description,
      order_id: order.id,
      prefill: opts.prefill || {},
      theme: { color: "#E23744" },
      modal: {
        ondismiss: () =>
          resolve({
            ok: false,
            cancelled: true,
            mode: "live",
            orderId: order.id,
            paymentId: "",
            error: "Payment cancelled by user.",
          }),
      },
      handler: async (response: {
        razorpay_order_id?: string;
        razorpay_payment_id?: string;
        razorpay_signature?: string;
      }) => {
        try {
          const verRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "live",
              orderId: response.razorpay_order_id || order.id,
              paymentId: response.razorpay_payment_id || "",
              signature: response.razorpay_signature || "",
              paymentIntentId,
            }),
          });
          const verJson = (await verRes.json()) as {
            ok?: boolean;
            verified?: boolean;
            message?: string;
          };
          if (!verRes.ok || !verJson.ok || !verJson.verified) {
            resolve({
              ok: false,
              mode: "live",
              orderId: order.id,
              paymentId: response.razorpay_payment_id || "",
              error: verJson.message || "Payment signature verification failed.",
            });
            return;
          }
          resolve({
            ok: true,
            mode: "live",
            orderId: response.razorpay_order_id || order.id,
            paymentId: response.razorpay_payment_id || "",
            paymentIntentId,
          });
        } catch (err) {
          resolve({
            ok: false,
            mode: "live",
            orderId: order.id,
            paymentId: "",
            error: err instanceof Error ? err.message : "Verification error",
          });
        }
      },
    });

    rzp.open();
  });
}
