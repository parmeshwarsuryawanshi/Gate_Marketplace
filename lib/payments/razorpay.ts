import crypto from "node:crypto";

export interface RazorpayOrderRequest {
  amountPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrderResponse {
  mode: "live" | "sandbox";
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
  keyId: string | null;
  notes?: Record<string, string>;
}

/**
 * Verifies Razorpay Checkout signature: HMAC-SHA256(orderId + "|" + paymentId, keySecret).
 */
export function verifyRazorpayCheckoutSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): boolean {
  if (!params.orderId || !params.paymentId || !params.signature || !params.secret) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", params.secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.signature.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Verifies Razorpay Webhook `x-razorpay-signature` header against raw request body.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}): boolean {
  if (!params.rawBody || !params.signature || !params.webhookSecret) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", params.webhookSecret)
    .update(params.rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.signature.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Creates a Razorpay Order via REST API when RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET are set,
 * or returns a sandbox order in local development environments without credentials.
 */
export async function createRazorpayOrder(req: RazorpayOrderRequest): Promise<RazorpayOrderResponse> {
  const amount = Math.max(100, Math.round(req.amountPaise));
  const currency = req.currency || "INR";
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";

  if (!keyId || !keySecret) {
    return {
      mode: "sandbox",
      id: `order_sandbox_${Date.now().toString(36)}`,
      amount,
      currency,
      receipt: req.receipt,
      status: "created",
      keyId: null,
      notes: req.notes,
    };
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount,
      currency,
      receipt: req.receipt.slice(0, 40),
      notes: req.notes || {},
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Razorpay order creation failed (${response.status}): ${errText}`);
  }

  const json = (await response.json()) as {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
    status: string;
  };

  return {
    mode: "live",
    id: json.id,
    amount: json.amount,
    currency: json.currency,
    receipt: json.receipt,
    status: json.status,
    keyId,
    notes: req.notes,
  };
}

export async function createRazorpayRefund(params: {
  paymentId: string;
  amountPaise: number;
  notes?: Record<string, string>;
}): Promise<{ ok: true; refundId: string; mode: "live" | "sandbox"; amountPaise: number }> {
  const amount = Math.max(100, Math.round(params.amountPaise));
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";

  if (!keyId || !keySecret || params.paymentId.startsWith("pay_sandbox_")) {
    return {
      ok: true,
      mode: "sandbox",
      refundId: `rfnd_sandbox_${Date.now().toString(36)}`,
      amountPaise: amount,
    };
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}/refund`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount,
      notes: params.notes || {},
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Razorpay refund failed (${response.status}): ${errText}`);
  }

  const json = (await response.json()) as { id: string; amount: number };
  return {
    ok: true,
    mode: "live",
    refundId: json.id,
    amountPaise: json.amount || amount,
  };
}
