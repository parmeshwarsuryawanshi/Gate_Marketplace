"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useMarket } from "@/components/market-provider";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { btnPrimary, btnSecondary, field, Note, Badge } from "@/components/ui";
import { SvgQrCode } from "@/components/gate-access-scanner";
import { inr } from "@/lib/format";
import type { Product } from "@/lib/types";

export default function PosPage() {
  const { state, createInvoice } = useMarket();
  const [feedback, setFeedback] = useState<string | null>(null);

  // Cart State
  const [cart, setCart] = useState<Array<{ product: Product; qty: number }>>([]);
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMode, setPaymentMode] = useState<"upi" | "cash" | "card">("upi");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [barcodeInput, setBarcodeInput] = useState("");

  // Receipt Modal State
  const [receipt, setReceipt] = useState<{
    invoiceNumber: string;
    customerName: string;
    customerPhone?: string;
    items: Array<{ name: string; qty: number; unitPrice: number; total: number }>;
    grandTotal: number;
    paymentMode: string;
    date: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const shop = state.shop;
  const products = useMemo(() => {
    if (!shop) return state.products;
    return state.products.filter((p) => p.shopId === shop.id);
  }, [state.products, shop]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ["All", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === "All" || p.category === selectedCategory;
      const matchSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.sku && p.sku.toLowerCase().includes(search.toLowerCase())) ||
        (p.barcode && p.barcode.toLowerCase().includes(search.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, search]);

  const addToCart = (product: Product) => {
    const avail = typeof product.stock === "number" ? product.stock : undefined;
    const existing = cart.find((item) => item.product.id === product.id);
    const nextQty = (existing?.qty || 0) + 1;
    if (avail !== undefined && nextQty > avail) {
      setFeedback(
        avail <= 0 ? `"${product.name}" is out of stock.` : `Only ${avail} unit(s) of "${product.name}" in stock.`
      );
      return;
    }
    setCart((prev) => {
      const found = prev.find((item) => item.product.id === product.id);
      if (found) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    const target = cart.find((item) => item.product.id === productId);
    if (target && delta > 0 && typeof target.product.stock === "number") {
      if (target.qty + delta > target.product.stock) {
        setFeedback(`Only ${target.product.stock} unit(s) of "${target.product.name}" in stock.`);
        return;
      }
    }
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as Array<{ product: Product; qty: number }>
    );
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    const match = products.find(
      (p) =>
        p.barcode?.toLowerCase() === barcodeInput.trim().toLowerCase() ||
        p.sku?.toLowerCase() === barcodeInput.trim().toLowerCase()
    );
    if (match) {
      addToCart(match);
      setBarcodeInput("");
    } else {
      setFeedback(`No product found with code "${barcodeInput}"`);
    }
  };

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.qty, 0);
  const taxTotal = Math.round(subtotal * 0.05); // 5% GST standard estimate
  const grandTotal = subtotal + taxTotal;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setFeedback(null);

    const items = cart.map((item) => ({
      productId: item.product.id,
      name: item.product.name,
      qty: item.qty,
      unitPrice: item.product.price,
      total: item.product.price * item.qty,
    }));

    const res = await createInvoice({
      customerName: customerName.trim() || "Walk-in Customer",
      customerPhone: customerPhone.trim() || undefined,
      items,
      subtotal,
      taxTotal,
      grandTotal,
      paymentMode,
    });

    setFeedback(res.message);
    if (res.ok) {
      setReceipt({
        invoiceNumber: res.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`,
        customerName: customerName || "Walk-in Customer",
        customerPhone: customerPhone || undefined,
        items,
        grandTotal,
        paymentMode: paymentMode.toUpperCase(),
        date: new Date().toLocaleString(),
      });
      setCart([]);
      setCustomerName("Walk-in Customer");
      setCustomerPhone("");
    }
  };

  return (
    <DashboardLayout
      title="Retail POS Register"
      subtitle="Fast point-of-sale terminal for physical stalls, pop-ups, and walk-in counter sales."
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/finance#receipts"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-50 shadow-2xs transition"
          >
            <svg className="w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>All Receipts ({state.invoices?.length ?? 0})</span>
          </Link>
          <Badge variant="success">REGISTER ONLINE</Badge>
          <span className="text-xs text-zinc-500 font-mono">STALL POS v4.0</span>
        </div>
      }
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Product Catalog & Fast-Tap Grid (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <Note>{feedback}</Note>

          {/* Quick Barcode Scanner & Search */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <form onSubmit={handleBarcodeSubmit}>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Scan barcode or enter SKU..."
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className={`${field} font-mono text-xs`}
                />
                <button type="submit" className="absolute right-2 top-2 text-xs font-semibold text-[#E23744] px-2 py-1 bg-red-50 rounded">
                  Enter
                </button>
              </div>
            </form>

            <input
              type="text"
              placeholder="Search items by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={field}
            />
          </div>

          {/* Category Quick Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                  selectedCategory === cat
                    ? "bg-[#E23744] text-white font-semibold shadow-xs"
                    : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProducts.map((p) => {
              const inStock = (p.stock ?? 10) > 0;
              return (
                <button
                  key={p.id}
                  disabled={!inStock}
                  onClick={() => addToCart(p)}
                  className={`flex flex-col justify-between p-3.5 rounded-2xl border text-left transition-all ${
                    inStock
                      ? "bg-white border-zinc-200/80 hover:border-[#E23744] hover:shadow-xs active:scale-98 cursor-pointer"
                      : "bg-zinc-50 border-zinc-200 opacity-60 cursor-not-allowed"
                  }`}
                >
                  <div>
                    <span className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wider block">
                      {p.category || "General"}
                    </span>
                    <h4 className="text-sm font-bold text-zinc-900 mt-1 line-clamp-2 leading-snug">
                      {p.name}
                    </h4>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#E23744]">{inr(p.price)}</span>
                    <span className="text-[11px] text-zinc-600">
                      {inStock ? `${p.stock ?? 10} left` : "Out of stock"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Ticket / Cart Panel (5 cols) */}
        <div className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs flex flex-col h-[calc(100vh-8rem)]">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h3 className="font-bold text-base text-zinc-900">Current Sale Ticket</h3>
              <button
                onClick={() => setCart([])}
                disabled={cart.length === 0}
                className="text-xs text-rose-600 hover:text-rose-700 font-semibold disabled:opacity-40"
              >
                Clear Ticket
              </button>
            </div>

            {/* Customer Details Inputs */}
            <div className="grid grid-cols-2 gap-2 my-3">
              <input
                type="text"
                placeholder="Customer Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className={`${field} text-xs py-1.5`}
              />
              <input
                type="tel"
                placeholder="Mobile (for SMS receipt)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className={`${field} text-xs py-1.5`}
              />
            </div>

            {/* Cart Line Items */}
            <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 pr-1">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-400">
                  <svg className="w-10 h-10 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  <p className="text-xs font-semibold text-zinc-600">Ticket is empty</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">Tap products on the left or scan barcode to add</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-zinc-900 truncate">{item.product.name}</p>
                      <p className="text-[11px] text-zinc-500">{inr(item.product.price)} each</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateQty(item.product.id, -1)}
                        className="w-6 h-6 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 flex items-center justify-center text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-zinc-900">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.product.id, 1)}
                        className="w-6 h-6 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 flex items-center justify-center text-xs font-bold"
                      >
                        +
                      </button>
                    </div>

                    <span className="text-xs font-bold text-zinc-900 w-16 text-right">
                      {inr(item.product.price * item.qty)}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Calculations & Payment Mode */}
            <div className="pt-3 border-t border-zinc-100 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-semibold text-zinc-900">{inr(subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Estimated GST (5%)</span>
                <span className="font-semibold text-zinc-900">{inr(taxTotal)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-zinc-900 pt-1 border-t border-zinc-100">
                <span>Grand Total</span>
                <span className="text-[#E23744]">{inr(grandTotal)}</span>
              </div>

              {/* Payment Mode Selector */}
              <div className="grid grid-cols-3 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentMode("upi")}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    paymentMode === "upi"
                      ? "bg-[#E23744] text-white border-[#E23744] shadow-xs"
                      : "bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  UPI QR
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode("cash")}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    paymentMode === "cash"
                      ? "bg-[#E23744] text-white border-[#E23744] shadow-xs"
                      : "bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  Cash
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode("card")}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    paymentMode === "card"
                      ? "bg-[#E23744] text-white border-[#E23744] shadow-xs"
                      : "bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  Card / POS
                </button>
              </div>

              {/* Charge Button */}
              <button
                disabled={cart.length === 0}
                onClick={handleCheckout}
                className={`${btnPrimary} w-full py-3.5 mt-2 text-sm justify-center font-bold`}
              >
                Charge {inr(grandTotal)} ({paymentMode.toUpperCase()})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Receipt Modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200 text-zinc-900">
            <div className="text-center pb-4 border-b border-dashed border-zinc-300">
              <span className="text-xs font-bold tracking-widest text-[#E23744] uppercase block mb-1">
                GATE RETAIL RECEIPT
              </span>
              <h2 className="text-base font-extrabold text-zinc-900">{shop?.name ?? "Digital Stall"}</h2>
              <p className="text-xs text-zinc-500">{shop?.area ?? "Marketplace"}, {shop?.city ?? "Pune"}</p>
              <p className="text-[11px] font-mono text-zinc-400 mt-1">{receipt.invoiceNumber} · {receipt.date}</p>
            </div>

            <div className="py-4 space-y-2 border-b border-dashed border-zinc-300 text-xs">
              <div className="flex justify-between text-zinc-500">
                <span>Customer:</span>
                <span className="font-semibold text-zinc-800">{receipt.customerName}</span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>Payment:</span>
                <span className="font-semibold text-zinc-800">{receipt.paymentMode}</span>
              </div>

              <div className="pt-2">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-zinc-200 text-[10px] text-zinc-400 uppercase">
                      <th className="py-1">Item</th>
                      <th className="py-1 text-center">Qty</th>
                      <th className="py-1 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {receipt.items.map((it, idx) => (
                      <tr key={idx} className="text-xs">
                        <td className="py-1 font-medium text-zinc-900">{it.name}</td>
                        <td className="py-1 text-center text-zinc-600">{it.qty}</td>
                        <td className="py-1 text-right font-semibold text-zinc-900">{inr(it.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="py-3 flex justify-between items-center text-sm font-bold border-b border-zinc-200">
              <span>Paid in Full</span>
              <span className="text-base text-[#E23744] font-extrabold">{inr(receipt.grandTotal)}</span>
            </div>

            {/* Live Scan QR Code for Customer */}
            {(() => {
              const receiptUrl = typeof window !== "undefined" ? `${window.location.origin}/receipts/${receipt.invoiceNumber}` : `/receipts/${receipt.invoiceNumber}`;
              const cleanPhone = receipt.customerPhone?.replace(/\D/g, "") || "";
              const waUrl = cleanPhone.length === 10
                ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Hi ${receipt.customerName}! Here is your digital receipt for ${inr(receipt.grandTotal)} from ${shop?.name || "Stall Store"}: ${receiptUrl}`)}`
                : null;

              return (
                <div className="pt-3 space-y-3">
                  <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 flex items-center gap-3">
                    <div className="p-1 bg-white rounded-lg border border-zinc-200 shrink-0 shadow-2xs">
                      <SvgQrCode value={receiptUrl} size={64} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-zinc-900">Scan for E-Receipt</p>
                      <p className="text-[10px] text-zinc-500">
                        Customer points phone camera at this QR code to open &amp; save their digital receipt.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(receiptUrl);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                      className="py-1.5 px-2 rounded-xl bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-semibold flex items-center justify-center gap-1 shadow-2xs transition"
                    >
                      <svg className="w-3.5 h-3.5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>{copiedLink ? "Copied!" : "Copy Link"}</span>
                    </button>

                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="py-1.5 px-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold border border-emerald-200 flex items-center justify-center gap-1 shadow-2xs transition"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.694.062-2.128-.535-1.428-.592-2.348-2.029-2.42-2.124-.072-.095-.572-.76-.572-1.448 0-.689.362-1.028.491-1.171.13-.143.284-.179.378-.179.095 0 .19.002.272.006.088.005.207-.033.324.249.12.289.414 1.013.452 1.088.037.075.062.164.012.263-.05.1-.075.163-.15.25-.075.088-.158.196-.226.263-.075.075-.153.157-.066.307.087.15.388.641.832 1.037.573.511 1.057.669 1.207.744.15.075.238.063.326-.038.088-.1.376-.438.476-.588.1-.15.2-.125.338-.075.138.05.877.413 1.028.488.15.075.25.113.288.175.037.062.037.362-.107.767z" />
                        </svg>
                        <span>WhatsApp</span>
                      </a>
                    ) : (
                      <Link
                        href={`/receipts/${receipt.invoiceNumber}`}
                        target="_blank"
                        className="py-1.5 px-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-semibold flex items-center justify-center gap-1 transition"
                      >
                        <span>Open Page ↗</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="pt-3 flex gap-2">
              <button
                onClick={() => window.print()}
                className={`${btnSecondary} flex-1 text-xs`}
              >
                Print Slip
              </button>
              <button
                onClick={() => setReceipt(null)}
                className={`${btnPrimary} flex-1 text-xs`}
              >
                Next Customer
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

