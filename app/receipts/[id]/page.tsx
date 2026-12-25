"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { SvgQrCode } from "@/components/gate-access-scanner";
import { ArrowLeftIcon, btnBackPill } from "@/components/ui";
import { inr } from "@/lib/format";

interface ReceiptPayload {
  id: string;
  receiptNumber: string;
  source: "offline_pos" | "online_storefront";
  sourceLabel: string;
  shop: {
    id: string;
    slug?: string;
    name: string;
    phone: string;
    area: string;
    category: string;
  };
  customer: {
    name: string;
    phone: string;
    address: string;
  };
  items: Array<{
    name: string;
    qty: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  taxTotal: number;
  deliveryFee: number;
  grandTotal: number;
  paymentMode: string;
  status: string;
  createdAt: string;
  notes?: string;
}

export default function PublicReceiptPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [receipt, setReceipt] = useState<ReceiptPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/receipts/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && data.receipt) {
          setReceipt(data.receipt);
        } else {
          setError(data.message || "Receipt not found.");
        }
      })
      .catch((err) => {
        setError(err.message || "Failed to load receipt.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Verifying and retrieving official digital receipt...</p>
        </div>
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto text-xl font-bold">
            !
          </div>
          <h2 className="text-lg font-bold text-slate-900">Receipt Not Found</h2>
          <p className="text-xs text-slate-500">
            {error || "The receipt link or QR code you scanned does not match an active transaction in the platform registry."}
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
            >
              Go to Homepage →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const cleanPhone = receipt.shop.phone?.replace(/\D/g, "") || "";
  const waContactUrl = cleanPhone ? `https://wa.me/91${cleanPhone}?text=Hi%20${encodeURIComponent(receipt.shop.name)},%20inquiring%20about%20receipt%20${receipt.receiptNumber}` : null;
  const currentUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 flex flex-col items-center justify-center print:bg-white print:p-0">
      
      {/* Top Floating Action Bar */}
      <div className="w-full max-w-lg mb-4 flex items-center justify-between gap-2 print:hidden">
        <Link
          href="/"
          className={btnBackPill}
        >
          <ArrowLeftIcon />
          <span>Back to Platform</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-2xs flex items-center gap-1 transition"
          >
            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span>{copied ? "Copied!" : "Share Receipt"}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs flex items-center gap-1 transition"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            <span>Download / Print</span>
          </button>
        </div>
      </div>

      {/* Main E-Receipt Document Container */}
      <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden print:shadow-none print:border-none print:max-w-none">
        
        {/* Verification Strip */}
        <div className="bg-slate-900 text-white px-6 py-3.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold uppercase tracking-wider text-slate-200">
              Verified Digital E-Receipt
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold text-[10px] border border-emerald-500/30">
            ✓ Genuine Transaction
          </span>
        </div>

        {/* Receipt Body */}
        <div className="p-6 sm:p-8 space-y-6">
          
          {/* Stall / Merchant Header */}
          <div className="flex items-start justify-between pb-6 border-b border-slate-100 gap-4">
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-extrabold text-xl text-slate-900 tracking-tight">
                  {receipt.shop.name}
                </h1>
                <svg className="w-4 h-4 text-blue-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {receipt.shop.category} · {receipt.shop.area}
              </p>
              <p className="text-xs text-slate-500">
                Helpline: {receipt.shop.phone || "9822001101"}
              </p>
            </div>

            <div className="text-right shrink-0">
              <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                #{receipt.receiptNumber}
              </span>
              <p className="text-[11px] text-slate-400 mt-1.5">
                {new Date(receipt.createdAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>
          </div>

          {/* Billed To / Channel Details */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Billed To
              </span>
              <p className="font-bold text-slate-900 mt-0.5">{receipt.customer.name}</p>
              <p className="text-slate-500">{receipt.customer.phone}</p>
              <p className="text-slate-400 text-[11px] mt-0.5">{receipt.customer.address}</p>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Transaction Mode
              </span>
              <p className="font-semibold text-slate-900 mt-0.5 capitalize">
                {receipt.paymentMode}
              </p>
              <p className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded inline-block mt-1 border border-emerald-200">
                ✓ {receipt.status.toUpperCase()}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">{receipt.sourceLabel}</p>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">
              <span>Item Description &amp; Qty</span>
              <span>Amount</span>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {receipt.items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900">{item.name}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Quantity: <strong>{item.qty}</strong> · Rate: {inr(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-extrabold text-slate-900 text-sm">
                    {inr(item.total)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Subtotal & Taxes */}
          <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold">{inr(receipt.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{receipt.source === "online_storefront" ? "Included GST (5%)" : "GST / Platform Tax (5%)"}</span>
              <span className="font-semibold">{inr(receipt.taxTotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Township Gate Delivery Fee</span>
              <span className="font-semibold text-emerald-600">FREE</span>
            </div>
            <div className="flex justify-between text-lg font-black text-slate-900 pt-3 border-t border-slate-200">
              <span>Grand Total</span>
              <span>{inr(receipt.grandTotal)}</span>
            </div>
          </div>

          {/* Scannable Verification QR Code on Receipt */}
          <div className="pt-6 border-t border-dashed border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Official Verification QR
              </span>
              <p className="text-xs font-bold text-slate-800">
                Gate Township Digital Audit Stamp
              </p>
              <p className="text-[11px] text-slate-500 max-w-xs">
                Scan with any mobile camera to verify transaction authenticity and access warranty / order history.
              </p>
            </div>

            <div className="p-2 bg-white rounded-2xl border border-slate-200 shadow-xs shrink-0">
              <SvgQrCode value={currentUrl} size={88} />
            </div>
          </div>

          {/* Customer Follow-up Actions (Hidden in Print) */}
          <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-2.5 print:hidden">
            {waContactUrl && (
              <a
                href={waContactUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.694.062-2.128-.535-1.428-.592-2.348-2.029-2.42-2.124-.072-.095-.572-.76-.572-1.448 0-.689.362-1.028.491-1.171.13-.143.284-.179.378-.179.095 0 .19.002.272.006.088.005.207-.033.324.249.12.289.414 1.013.452 1.088.037.075.062.164.012.263-.05.1-.075.163-.15.25-.075.088-.158.196-.226.263-.075.075-.153.157-.066.307.087.15.388.641.832 1.037.573.511 1.057.669 1.207.744.15.075.238.063.326-.038.088-.1.376-.438.476-.588.1-.15.2-.125.338-.075.138.05.877.413 1.028.488.15.075.25.113.288.175.037.062.037.362-.107.767z" />
                </svg>
                <span>Contact Stall on WhatsApp</span>
              </a>
            )}

            <Link
              href={receipt.shop.slug ? `/shops/${receipt.shop.slug}` : "/shops"}
              className="w-full sm:w-auto flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition"
            >
              <span>Visit Stall &amp; Order Again →</span>
            </Link>
          </div>

        </div>

        {/* Bottom Security Watermark */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 text-center text-[10px] text-slate-400">
          Electronic Receipt generated by Gate Platform · Compliant with Digital Commerce Guidelines
        </div>

      </div>

    </div>
  );
}
