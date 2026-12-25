"use client";

import React, { useState } from "react";
import { SvgQrCode } from "@/components/gate-access-scanner";
import { inr } from "@/lib/format";

export interface UnifiedReceiptData {
  id: string;
  receiptNumber: string;
  source: "offline_pos" | "online_storefront";
  shop: {
    id?: string;
    name: string;
    phone?: string;
    area?: string;
    category?: string;
    slug?: string;
  };
  customer: {
    name: string;
    phone?: string;
    address?: string;
  };
  items: Array<{
    name: string;
    qty: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  taxTotal: number;
  deliveryFee?: number;
  grandTotal: number;
  paymentMode: string;
  status: string;
  date: string;
  notes?: string;
}

interface ReceiptModalProps {
  receipt: UnifiedReceiptData;
  onClose: () => void;
}

export function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"standard" | "thermal">("standard");

  const receiptUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/receipts/${receipt.receiptNumber || receipt.id}`
      : `/receipts/${receipt.receiptNumber || receipt.id}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(receiptUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const cleanPhone = receipt.customer.phone?.replace(/\D/g, "") || "";
  const waMessage = encodeURIComponent(
    `Hello ${receipt.customer.name}! Here is your digital receipt for ${inr(receipt.grandTotal)} from ${receipt.shop.name}: ${receiptUrl}\n\nThank you for shopping with us!`
  );
  const waUrl = cleanPhone.length === 10 ? `https://wa.me/91${cleanPhone}?text=${waMessage}` : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Top Control Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Digital E-Receipt &amp; QR
                </span>
                <span className="text-[10px] font-semibold bg-white/10 text-slate-300 px-2 py-0.5 rounded-full">
                  {receipt.source === "offline_pos" ? "🏬 Offline POS Sale" : "🌐 Online Store Order"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Receipt #{receipt.receiptNumber} · {receipt.shop.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Switcher: Standard Invoice vs Thermal POS slip */}
            <div className="bg-slate-800 p-0.5 rounded-xl flex items-center border border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode("standard")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  viewMode === "standard" ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setViewMode("thermal")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  viewMode === "thermal" ? "bg-white text-slate-900" : "text-slate-400 hover:text-white"
                }`}
              >
                Thermal Slip
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* QR Code & Share Action Ribbon for In-Person Customer Scan */}
        <div className="p-4 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-white rounded-xl border border-slate-200 shadow-xs shrink-0">
              <SvgQrCode value={receiptUrl} size={64} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <span>Scan QR for Customer E-Receipt</span>
                <span className="text-[10px] font-normal text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                  Instant Link
                </span>
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs">
                Customer points their phone camera at this QR code to instantly open &amp; download their official receipt.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 sm:flex-initial px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 shadow-2xs transition"
            >
              <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span>{copied ? "Copied!" : "Copy Link"}</span>
            </button>

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 sm:flex-initial px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.694.062-2.128-.535-1.428-.592-2.348-2.029-2.42-2.124-.072-.095-.572-.76-.572-1.448 0-.689.362-1.028.491-1.171.13-.143.284-.179.378-.179.095 0 .19.002.272.006.088.005.207-.033.324.249.12.289.414 1.013.452 1.088.037.075.062.164.012.263-.05.1-.075.163-.15.25-.075.088-.158.196-.226.263-.075.075-.153.157-.066.307.087.15.388.641.832 1.037.573.511 1.057.669 1.207.744.15.075.238.063.326-.038.088-.1.376-.438.476-.588.1-.15.2-.125.338-.075.138.05.877.413 1.028.488.15.075.25.113.288.175.037.062.037.362-.107.767z" />
                </svg>
                <span>WhatsApp</span>
              </a>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/60 flex justify-center">
          
          {/* STANDARD INVOICE LAYOUT */}
          {viewMode === "standard" ? (
            <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 text-slate-800 print:shadow-none print:border-none print:p-0">
              {/* Receipt Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-200">
                <div>
                  <h3 className="font-extrabold text-lg text-slate-900 tracking-tight">
                    {receipt.shop.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {receipt.shop.area || "Hadapsar"} · {receipt.shop.category || "Verified Stall Partner"}
                  </p>
                  <p className="text-xs text-slate-500">
                    Phone: {receipt.shop.phone || "9822001101"}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                    ✓ PAID &amp; RECORDED
                  </span>
                  <p className="font-mono text-xs font-bold text-slate-900 mt-1">
                    #{receipt.receiptNumber}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {receipt.date}
                  </p>
                </div>
              </div>

              {/* Billed To Customer */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Customer Details
                  </span>
                  <p className="font-bold text-slate-900 mt-0.5">{receipt.customer.name}</p>
                  <p className="text-slate-500">{receipt.customer.phone || "Walk-in Buyer"}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Order Channel
                  </span>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {receipt.source === "offline_pos" ? "Physical Stall Counter (POS)" : "Online Storefront"}
                  </p>
                  <p className="text-slate-500 capitalize">{receipt.paymentMode}</p>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
                  <span>Item &amp; Quantity</span>
                  <span>Amount</span>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                  {receipt.items.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.qty} × {inr(item.unitPrice)}
                        </p>
                      </div>
                      <p className="font-bold text-slate-900">{inr(item.total)}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Calculation */}
              <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{inr(receipt.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST / Tax (5%)</span>
                  <span>{inr(receipt.taxTotal)}</span>
                </div>
                {receipt.deliveryFee !== undefined && (
                  <div className="flex justify-between text-slate-600">
                    <span>Gate Delivery</span>
                    <span>{receipt.deliveryFee === 0 ? "FREE" : inr(receipt.deliveryFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total Amount Paid</span>
                  <span>{inr(receipt.grandTotal)}</span>
                </div>
              </div>

              {/* Bottom Footer Note */}
              <div className="pt-4 border-t border-dashed border-slate-200 text-center space-y-1">
                <p className="text-xs font-semibold text-slate-800">
                  Thank you for supporting neighborhood stalls &amp; local artisans!
                </p>
                <p className="text-[10px] text-slate-400">
                  Verified by Gate Township Platform · Digital Receipt #{receipt.receiptNumber}
                </p>
              </div>
            </div>
          ) : (
            /* THERMAL RECEIPT SLIP LAYOUT (80mm width look) */
            <div className="w-full max-w-[340px] bg-white rounded-xl border border-slate-300 p-5 shadow-sm space-y-4 font-mono text-xs text-slate-900">
              <div className="text-center space-y-1 border-b border-dashed border-slate-400 pb-3">
                <h4 className="font-black text-sm uppercase">{receipt.shop.name}</h4>
                <p className="text-[11px]">{receipt.shop.area} · Pune</p>
                <p className="text-[11px]">Tel: {receipt.shop.phone || "9822001101"}</p>
                <p className="text-[10px] pt-1 font-bold">*** RETAIL RECEIPT ***</p>
              </div>

              <div className="space-y-1 text-[11px] border-b border-dashed border-slate-400 pb-2">
                <div className="flex justify-between">
                  <span>BILL NO:</span>
                  <span className="font-bold">{receipt.receiptNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>DATE:</span>
                  <span>{receipt.date}</span>
                </div>
                <div className="flex justify-between">
                  <span>CUSTOMER:</span>
                  <span>{receipt.customer.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>PAY MODE:</span>
                  <span className="uppercase font-bold">{receipt.paymentMode}</span>
                </div>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-slate-400 pb-3">
                <div className="flex justify-between font-bold text-[10px] uppercase">
                  <span>Item</span>
                  <span>Qty / Rate / Total</span>
                </div>
                {receipt.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-[11px]">
                    <span className="truncate max-w-[150px]">{it.name}</span>
                    <span>{it.qty}x{it.unitPrice} = {it.total}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11px] border-b border-dashed border-slate-400 pb-2">
                <div className="flex justify-between">
                  <span>SUBTOTAL:</span>
                  <span>{inr(receipt.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>TAX (GST):</span>
                  <span>{inr(receipt.taxTotal)}</span>
                </div>
                <div className="flex justify-between font-black text-xs pt-1">
                  <span>TOTAL:</span>
                  <span>{inr(receipt.grandTotal)}</span>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center pt-2 space-y-1 text-center">
                <SvgQrCode value={receiptUrl} size={90} />
                <p className="text-[9px] text-slate-500">Scan to save digital e-bill</p>
                <p className="text-[10px] font-bold">THANK YOU · VISIT AGAIN</p>
              </div>
            </div>
          )}

        </div>

        {/* Modal Bottom Footer */}
        <div className="px-5 py-3 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
          <p className="text-xs text-slate-500">
            Digital link: <code className="text-[11px] bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-800">{receiptUrl.replace(/https?:\/\/[^/]+/, "")}</code>
          </p>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
