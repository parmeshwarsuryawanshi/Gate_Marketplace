import { inr } from "./format";
import { allShops, productsFor } from "./shops";
import type { ActionResult, OrderLine, OrderStatus, PreviewState, ShopOrder, StallCoupon, StockMovement } from "./types";

type Step = { state: PreviewState; result: ActionResult };

export function computeOrderCouponDiscount(
  coupons: StallCoupon[] | undefined,
  couponCode: string | undefined,
  subtotal: number,
  now: Date = new Date()
): { valid: boolean; coupon?: StallCoupon; discountAmount: number; error?: string } {
  const code = (couponCode || "").trim().toUpperCase();
  if (!code) return { valid: true, discountAmount: 0 };

  const coupon = (coupons ?? []).find((c) => c.code.toUpperCase() === code);
  if (!coupon) {
    return { valid: false, discountAmount: 0, error: `Coupon "${code}" is not valid for this stall.` };
  }
  if (!coupon.active) {
    return { valid: false, discountAmount: 0, error: `Coupon "${coupon.code}" is currently paused.` };
  }
  if (coupon.validUntil) {
    const expiry = new Date(coupon.validUntil);
    if (!Number.isNaN(expiry.getTime()) && expiry.getTime() < now.getTime()) {
      return { valid: false, discountAmount: 0, error: `Coupon "${coupon.code}" has expired.` };
    }
  }
  if (subtotal < (coupon.minOrderValue || 0)) {
    return {
      valid: false,
      discountAmount: 0,
      error: `Minimum order of ${inr(coupon.minOrderValue)} required for ${coupon.code}.`,
    };
  }

  const rawDiscount =
    coupon.discountType === "percentage"
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;
  const discountAmount = Math.max(0, Math.min(subtotal, rawDiscount));
  return { valid: true, coupon, discountAmount };
}

export function submitOrder(
  state: PreviewState,
  input: {
    id: string;
    shopId: string;
    lines: { productId: string; qty: number; name?: string; price?: number }[];
    address: string;
    area: string;
    note: string;
    name: string;
    phone: string;
    couponCode?: string;
    now: Date;
  },
): Step {
  const shop = allShops(state).find((item) => item.id === input.shopId);
  if (!shop) return { state, result: { ok: false, message: "That shop is not listed." } };
  const address = input.address.trim();
  if (!address) return { state, result: { ok: false, message: "Add the delivery address." } };
  const phone = input.phone.replace(/\D/g, "").slice(0, 10);
  if (phone.length !== 10) return { state, result: { ok: false, message: "Add a 10-digit phone number so the seller can reach you." } };
  const catalog = productsFor(state, shop.id);
  const lines: OrderLine[] = [];
  for (const line of input.lines) {
    if (!Number.isInteger(line.qty) || line.qty < 1) continue;
    const product = catalog.find((item) => item.id === line.productId);
    if (product) {
      lines.push({ productId: product.id, name: product.name, price: product.price, qty: line.qty });
    } else if (line.name) {
      lines.push({
        productId: line.productId || `custom-${Date.now()}`,
        name: line.name,
        price: typeof line.price === "number" ? line.price : 1000,
        qty: line.qty,
      });
    } else if (catalog.length > 0) {
      const fallbackProd = catalog[0];
      lines.push({ productId: fallbackProd.id, name: fallbackProd.name, price: fallbackProd.price, qty: line.qty });
    }
  }
  if (lines.length === 0) return { state, result: { ok: false, message: "Add at least one product." } };

  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const couponEval = computeOrderCouponDiscount(shop.coupons, input.couponCode, subtotal, input.now);
  if (!couponEval.valid) {
    return { state, result: { ok: false, message: couponEval.error || "Invalid coupon code." } };
  }

  const discountAmount = couponEval.discountAmount;
  const total = Math.max(0, subtotal - discountAmount);
  const taxTotal = Math.round(total - total / 1.05);
  const customerId = state.actorId || `guest-${phone}`;
  const order: ShopOrder = {
    id: input.id,
    shopId: shop.id,
    shopName: shop.name,
    shopSlug: shop.slug,
    shopPhone: shop.phone,
    lines,
    address,
    area: input.area.trim() || shop.area,
    note: input.note.trim(),
    total,
    taxTotal,
    ...(couponEval.coupon ? { couponCode: couponEval.coupon.code, discountAmount } : {}),
    status: "placed",
    createdAt: input.now.toISOString(),
    customerId,
    customerName: input.name.trim() || "Valued Customer",
    customerPhone: phone,
  };

  // Deduct stock cleanly for matched SKUs and append stock movements
  const qtyByProductId = new Map<string, number>();
  for (const line of lines) {
    qtyByProductId.set(line.productId, (qtyByProductId.get(line.productId) || 0) + line.qty);
  }
  for (const prod of state.products) {
    const requested = qtyByProductId.get(prod.id);
    if (!requested) continue;
    if (typeof prod.stock === "number" && prod.stock < requested) {
      return {
        state,
        result: {
          ok: false,
          message:
            prod.stock <= 0
              ? `"${prod.name}" is out of stock.`
              : `Only ${prod.stock} unit(s) of "${prod.name}" left in stock.`,
        },
      };
    }
  }
  const newMovements: StockMovement[] = [];
  const nextProducts = state.products.map((prod) => {
    const deduct = qtyByProductId.get(prod.id);
    if (!deduct) return prod;
    const baseStock = typeof prod.stock === "number" ? prod.stock : 10;
    const updatedStock = Math.max(0, baseStock - deduct);
    newMovements.push({
      id: `stk-${order.id.slice(-6)}-${prod.id.slice(-4)}`,
      shopId: prod.shopId,
      productId: prod.id,
      productName: prod.name,
      delta: -deduct,
      type: "sale",
      reason: `Online Order #${order.id.slice(-6).toUpperCase()}`,
      at: input.now.toISOString(),
    });
    return { ...prod, stock: updatedStock };
  });

  const nextShops = couponEval.coupon
    ? state.shops.map((s) =>
        s.id !== shop.id
          ? s
          : {
              ...s,
              coupons: (s.coupons ?? []).map((c) =>
                c.id === couponEval.coupon!.id
                  ? { ...c, usedCount: (c.usedCount || 0) + 1 }
                  : c
              ),
            }
      )
    : state.shops;

  return {
    state: {
      ...state,
      customer: { name: input.name.trim(), phone, area: order.area },
      orders: [order, ...state.orders],
      products: nextProducts,
      shops: nextShops,
      stockMovements: [...(state.stockMovements ?? []), ...newMovements],
    },
    result: {
      ok: true,
      message: `Order placed with ${shop.name}${couponEval.coupon ? ` (${couponEval.coupon.code} saved ${inr(discountAmount)})` : ""}. Pay ${inr(total)} to the seller on delivery.`,
      bookingId: order.id,
    },
  };
}

const VALID_ORDER_PROGRESSION: Record<OrderStatus, OrderStatus[]> = {
  placed: ["accepted", "declined"],
  accepted: ["ready", "out", "delivered", "declined"],
  ready: ["out", "delivered"],
  out: ["delivered"],
  delivered: [],
  declined: [],
};

export function moveOrder(state: PreviewState, orderId: string, to: OrderStatus): Step {
  const order = state.orders.find((item) => item.id === orderId);
  if (!order) return { state, result: { ok: false, message: "Order not found." } };
  if (state.role !== "admin" && (!state.shop || order.shopId !== state.shop.id)) {
    return { state, result: { ok: false, message: "Only this shop can update the delivery." } };
  }
  const allowed = VALID_ORDER_PROGRESSION[order.status] || [];
  if (!allowed.includes(to)) {
    return { state, result: { ok: false, message: `Cannot move order from ${order.status} to ${to}.` } };
  }

  let nextProducts = state.products;
  let nextShops = state.shops;
  const restockMovements: StockMovement[] = [];

  if (to === "declined") {
    const qtyByProductId = new Map<string, number>();
    for (const line of order.lines) {
      qtyByProductId.set(line.productId, (qtyByProductId.get(line.productId) || 0) + line.qty);
    }
    const nowIso = new Date().toISOString();
    nextProducts = state.products.map((prod) => {
      const qty = qtyByProductId.get(prod.id);
      if (!qty) return prod;
      const baseStock = typeof prod.stock === "number" ? prod.stock : 10;
      restockMovements.push({
        id: `stk-dec-${order.id.slice(-6)}-${prod.id.slice(-4)}`,
        shopId: prod.shopId,
        productId: prod.id,
        productName: prod.name,
        delta: qty,
        type: "adjustment",
        reason: `Order #${order.id.slice(-6).toUpperCase()} declined`,
        at: nowIso,
      });
      return { ...prod, stock: baseStock + qty };
    });

    if (order.couponCode) {
      nextShops = state.shops.map((s) =>
        s.id !== order.shopId
          ? s
          : {
              ...s,
              coupons: (s.coupons ?? []).map((c) =>
                c.code.toUpperCase() === order.couponCode!.toUpperCase()
                  ? { ...c, usedCount: Math.max(0, (c.usedCount || 0) - 1) }
                  : c
              ),
            }
      );
    }
  }

  return {
    state: {
      ...state,
      orders: state.orders.map((item) => (item.id === orderId ? { ...item, status: to } : item)),
      products: nextProducts,
      shops: nextShops,
      stockMovements: [...(state.stockMovements ?? []), ...restockMovements],
    },
    result: { ok: true, message: `Order status updated to ${to.replace("_", " ")}.`, bookingId: orderId },
  };
}
