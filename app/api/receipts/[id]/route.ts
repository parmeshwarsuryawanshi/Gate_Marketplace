import { NextResponse } from "next/server";
import { readDb } from "@/lib/server/db";
import { checkRateLimit, clientIpFromRequest } from "@/lib/server/rate-limit";
import { currentUser } from "@/lib/server/session";

function maskPhone(raw?: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length < 4) return "Private";
  return `••••••${digits.slice(-4)}`;
}

function maskBuyerName(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "Verified Customer";
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return `${parts[0][0] || "C"}***`;
  return `${parts[0]} ${parts[1][0]}.`;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`receipt:${ip}`, { limit: 60, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, message: "Too many receipt requests. Retry shortly." }, { status: 429 });
  }
  const { id } = await params;
  const user = await currentUser();
  const db = await readDb();

  // 1. Check if ID matches an Invoice (e.g. Offline POS Receipt or Tax Invoice)
  const invoice = (db.invoices ?? []).find(
    (inv) =>
      inv.id.toLowerCase() === id.toLowerCase() ||
      inv.invoiceNumber.toLowerCase() === id.toLowerCase()
  );

  if (invoice) {
    const matchedShop = db.shops.find((s) => s.id === invoice.shopId);
    const shop = matchedShop || {
      id: invoice.shopId,
      slug: "",
      name: "Township Merchant Stall",
      phone: "9822001101",
      area: "Hadapsar",
      category: "Retail Store",
    };

    const canViewCustomerPii = Boolean(
      user &&
        (user.role === "admin" ||
          (matchedShop && matchedShop.ownerId === user.id) ||
          (user.phone && invoice.customerPhone && user.phone === invoice.customerPhone))
    );

    return NextResponse.json({
      ok: true,
      receipt: {
        id: invoice.id,
        receiptNumber: invoice.invoiceNumber,
        source: "offline_pos" as const,
        sourceLabel: "Stall POS Counter Checkout",
        shop: {
          id: shop.id,
          slug: matchedShop?.slug || "",
          name: shop.name,
          phone: shop.phone,
          area: shop.area,
          category: shop.category,
        },
        customer: {
          name: canViewCustomerPii ? invoice.customerName : maskBuyerName(invoice.customerName),
          phone: canViewCustomerPii
            ? invoice.customerPhone || "Walk-in Customer"
            : invoice.customerPhone
            ? maskPhone(invoice.customerPhone)
            : "Walk-in Customer",
          address: "Flea Stall / On-Site Counter",
        },
        items: invoice.items.map((it) => ({
          name: it.name,
          qty: it.qty,
          unitPrice: it.unitPrice,
          total: it.total,
        })),
        subtotal: invoice.subtotal,
        taxTotal: invoice.taxTotal,
        deliveryFee: 0,
        grandTotal: invoice.grandTotal,
        paymentMode: invoice.paymentMode,
        status: invoice.status,
        createdAt: invoice.createdAt,
        notes: invoice.notes || "Official POS Counter Receipt with Gate Verification",
      },
    });
  }

  // 2. Check if ID matches a ShopOrder (e.g. Online Storefront Order)
  const order = (db.orders ?? []).find(
    (o) =>
      o.id.toLowerCase() === id.toLowerCase() ||
      o.id.replace(/^ord[-_]/i, "").toLowerCase() === id.toLowerCase()
  );

  if (order) {
    const matchedShop = db.shops.find((s) => s.id === order.shopId);
    const shop = matchedShop || {
      id: order.shopId,
      slug: "",
      name: order.shopName,
      phone: order.shopPhone,
      area: order.area,
      category: "Online Boutique",
    };

    const canViewCustomerPii = Boolean(
      user &&
        (user.role === "admin" ||
          (matchedShop && matchedShop.ownerId === user.id) ||
          order.customerId === user.id ||
          (user.phone && order.customerPhone && user.phone === order.customerPhone))
    );

    const grossTotal =
      typeof order.total === "number" && order.total > 0
        ? order.total
        : order.lines.reduce((sum, l) => sum + l.price * l.qty, 0);
    const taxTotal = order.taxTotal ?? Math.round(grossTotal - grossTotal / 1.05);
    const subtotal = grossTotal - taxTotal;

    return NextResponse.json({
      ok: true,
      receipt: {
        id: order.id,
        receiptNumber: `ORD-${order.id.slice(-6).toUpperCase()}`,
        source: "online_storefront" as const,
        sourceLabel: "Online Storefront Order",
        shop: {
          id: shop.id,
          slug: matchedShop?.slug || "",
          name: order.shopName || shop.name,
          phone: order.shopPhone || shop.phone,
          area: order.area || shop.area,
          category: shop.category,
        },
        customer: {
          name: canViewCustomerPii ? order.customerName || "Customer" : maskBuyerName(order.customerName),
          phone: canViewCustomerPii ? order.customerPhone || "" : maskPhone(order.customerPhone),
          address: canViewCustomerPii
            ? `${order.address}, ${order.area}`
            : `${order.area || "Pune"} (Sign in to view full delivery address)`,
        },
        items: order.lines.map((l) => ({
          name: l.name,
          qty: l.qty,
          unitPrice: l.price,
          total: l.price * l.qty,
        })),
        subtotal,
        taxTotal,
        deliveryFee: 0,
        grandTotal: grossTotal,
        paymentMode: "Pay on Gate Delivery (UPI/Cash)",
        status: order.status === "delivered" ? "paid" : "verified",
        createdAt: order.createdAt,
        notes: canViewCustomerPii
          ? order.note || "Township Gate Direct Delivery with Open-Box Verification"
          : "Township Gate Direct Delivery with Open-Box Verification",
      },
    });
  }

  return NextResponse.json({ ok: false, message: "Receipt not found." }, { status: 404 });
}
