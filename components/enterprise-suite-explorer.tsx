"use client";

import React, { useState } from "react";
import Link from "next/link";
import { QrCodeSvg } from "@/lib/event-planner/qr-code";
import { btnPrimary, btnSecondary, btnOlive } from "@/components/ui";

type SuiteModuleId = "website" | "catalogue" | "pos" | "crm" | "finance" | "marketing";

interface SuiteModule {
  id: SuiteModuleId;
  title: string;
  tagline: string;
  badge: string;
  badgeClass: string;
  url: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  iconPath: string;
}

const SUITE_MODULES: SuiteModule[] = [
  {
    id: "website",
    title: "Digital Boutique Website",
    tagline: "Launch a responsive online store in 60s with 75-section builder & custom domain.",
    badge: "SSL Secured",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    url: "https://brand.gate.store",
    primaryHref: "/websites",
    primaryLabel: "Explore Boutique Themes →",
    secondaryHref: "/studio",
    secondaryLabel: "Open 75-Section Studio",
    iconPath: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5",
  },
  {
    id: "catalogue",
    title: "Catalogue & Variant Engine",
    tagline: "Multi-color, multi-capacity SKUs, pricing tiers, ratings & CSV bulk import.",
    badge: "CSV Bulk Ready",
    badgeClass: "bg-[#F5EFE4] text-slate-800 border-[#ECE5D8]",
    url: "gate.app/products",
    primaryHref: "/products",
    primaryLabel: "Manage Catalogues →",
    secondaryHref: "/inventory",
    secondaryLabel: "Central Stock",
    iconPath: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  },
  {
    id: "pos",
    title: "Orders & Retail POS",
    tagline: "Bill stall walk-ins and online deliveries with thermal slips & instant UPI QR.",
    badge: "Thermal + UPI QR",
    badgeClass: "bg-gradient-to-r from-[#FFF1F2] to-[#FEF3C7] text-[#9A3412] border-[#FDBA74]/70",
    url: "gate.app/pos",
    primaryHref: "/pos",
    primaryLabel: "Launch Retail POS →",
    secondaryHref: "/sell",
    secondaryLabel: "Orders Queue",
    iconPath: "M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z",
  },
  {
    id: "crm",
    title: "CRM & Customer Retention",
    tagline: "Capture verified township buyers, track repeat VIPs & send WhatsApp drops.",
    badge: "VIP Retention",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    url: "gate.app/crm/customers",
    primaryHref: "/crm/customers",
    primaryLabel: "Open Customer CRM →",
    secondaryHref: "/crm/leads",
    secondaryLabel: "Society Leads",
    iconPath: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197",
  },
  {
    id: "finance",
    title: "Inventory & Financial P&L",
    tagline: "Real-time stock alerts, GST break-even ledger, stall rent & T+0 bank payouts.",
    badge: "T+0 Settlement",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    url: "gate.app/finance",
    primaryHref: "/finance",
    primaryLabel: "View Financial P&L →",
    secondaryHref: "/reports",
    secondaryLabel: "Audit Statements",
    iconPath: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  },
  {
    id: "marketing",
    title: "Canva Creative Studio",
    tagline: "Design Instagram flyers, WhatsApp offers & printable 5×7 UPI counter standees.",
    badge: "Stall & Event Suites",
    badgeClass: "bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] text-[#9A3412] border-[#FDBA74]/70",
    url: "gate.app/marketing",
    primaryHref: "/marketing",
    primaryLabel: "Open Creative Studio →",
    secondaryHref: "/marketing/social",
    secondaryLabel: "Social Hub",
    iconPath: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
  },
];

/**
 * Interactive Split Workbench Explorer for Gate Enterprise Commerce Suite (Option A).
 */
export function EnterpriseSuiteExplorer() {
  const [activeId, setActiveId] = useState<SuiteModuleId>("website");
  const active = SUITE_MODULES.find((m) => m.id === activeId) || SUITE_MODULES[0];

  return (
    <section
      id="business-platform"
      className="bg-[#F6EFE2] border-b border-[#ECE5D8] py-12 sm:py-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Clean Standard Header */}
        <div className="text-center max-w-3xl mx-auto space-y-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border border-[#FDBA74]/70 text-[#9A3412] text-[11px] font-bold tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
            Gate Enterprise Commerce Suite
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#0F172A] font-serif">
            Everything You Need to Build and Scale Your Business.
          </h2>
          <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
            Explore all six connected merchant tools below—from self-service digital storefronts to retail POS, Customer 360, GST P&amp;L, and Canva-grade Creative Studio.
          </p>
        </div>

        {/* Option A: Asymmetric Split Interactive Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Rail: 6 Interactive Module Switchers */}
          <div className="lg:col-span-5 flex flex-col gap-2">
            {SUITE_MODULES.map((mod) => {
              const isSelected = mod.id === active.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveId(mod.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                    isSelected
                      ? "bg-white border-[#FDBA74] shadow-sm ring-1 ring-[#FDBA74]/40"
                      : "bg-white/60 hover:bg-white border-[#ECE5D8] opacity-85 hover:opacity-100"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition ${
                      isSelected
                        ? "bg-gradient-to-br from-[#E23744] via-[#EA580C] to-[#D97706] text-white border-transparent shadow-xs"
                        : "bg-[#FCF7EF] text-slate-600 border-[#ECE5D8]"
                    }`}
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                      <path strokeLinecap="round" strokeLinejoin="round" d={mod.iconPath} />
                    </svg>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-extrabold truncate ${isSelected ? "text-[#0F172A]" : "text-slate-800"}`}>
                        {mod.title}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${mod.badgeClass}`}>
                        {mod.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] mt-1 leading-snug line-clamp-2">{mod.tagline}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Frame: Live Interactive Workspace Preview Window */}
          <div className="lg:col-span-7 rounded-3xl border border-[#ECE5D8] bg-white shadow-sm overflow-hidden flex flex-col justify-between">
            {/* Crisp Browser Chrome Bar */}
            <div className="px-5 py-3.5 border-b border-[#ECE5D8] bg-[#FCF7EF]/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E23744]/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              </div>
              <div className="px-3 py-1 rounded-lg bg-white border border-[#ECE5D8] font-mono text-[11px] font-semibold text-[#9A3412] truncate max-w-[260px]">
                {active.url}
              </div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Module
              </span>
            </div>

            {/* Dynamic Workspace Mockup Canvas */}
            <div className="p-5 sm:p-7 flex-1 flex flex-col justify-center bg-gradient-to-b from-white to-[#FCF7EF]/40 space-y-5">
              {active.id === "website" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 border border-[#FDBA74]/60 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A3412]">75-Section Storefront</span>
                      <h3 className="text-lg font-black text-[#0F172A]">Kaju Katli Co · Artisan Boutique</h3>
                      <p className="text-xs text-[#57534E]">DEV / UAT / PROD Checkpoints · Responsive Mobile Preview</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-[#ECE5D8] text-[10px] font-mono font-bold text-emerald-700 shrink-0">
                      HTTPS Active
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { name: "Gift Box 500g", price: "₹650", stock: "In Stock" },
                      { name: "Royal Pista Barfi", price: "₹890", stock: "Bestseller" },
                      { name: "Dry Fruit Hamper", price: "₹1,450", stock: "35m Handover" },
                    ].map((card) => (
                      <div key={card.name} className="p-3 rounded-2xl border border-[#ECE5D8] bg-white space-y-1.5">
                        <div className="h-14 rounded-xl bg-gradient-to-br from-[#FCF7EF] to-[#F5EFE4] border border-[#ECE5D8]" />
                        <p className="text-xs font-bold text-[#0F172A] truncate">{card.name}</p>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono font-bold text-[#C81E2B]">{card.price}</span>
                          <span className="text-[10px] text-emerald-700 font-semibold">{card.stock}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {active.id === "catalogue" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#0F172A]">Multi-Variant SKU Matrix</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F5EFE4] border border-[#ECE5D8] text-[10px] font-bold text-slate-700">
                      42 Active Variants
                    </span>
                  </div>
                  <div className="rounded-2xl border border-[#ECE5D8] bg-white divide-y divide-[#ECE5D8] overflow-hidden text-xs">
                    {[
                      { sku: "SKU #REF-653L", name: "Bespoke Convertible Fridge · Matte Steel", price: "₹82,990", tag: "EMI + Warranty" },
                      { sku: "SKU #PHN-12GB", name: "5G Pro Flagship · Titanium Sunset", price: "₹28,999", tag: "3 Colors" },
                      { sku: "SKU #SAR-410K", name: "Pure Silk Festive Kurta Set · M/L/XL", price: "₹2,450", tag: "42 Units" },
                    ].map((row) => (
                      <div key={row.sku} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] font-bold text-[#EA580C]">{row.sku}</p>
                          <p className="font-bold text-[#0F172A] truncate">{row.name}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono font-black text-[#0F172A]">{row.price}</p>
                          <span className="text-[10px] text-emerald-700 font-semibold">{row.tag}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {active.id === "pos" && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-7 rounded-2xl border border-[#ECE5D8] bg-[#FCF7EF] p-4 space-y-2.5 font-mono text-xs">
                    <div className="flex items-center justify-between border-b border-[#ECE5D8] pb-2">
                      <span className="font-bold text-[#0F172A]">BILL #9921 · COUNTER 1</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                        PAID UPI
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px] text-slate-700">
                      <div className="flex justify-between">
                        <span>2 × Craft Honey Jar</span>
                        <span>₹700.00</span>
                      </div>
                      <div className="flex justify-between">
                        <span>1 × Festive Box (GST Incl.)</span>
                        <span>₹540.00</span>
                      </div>
                    </div>
                    <div className="border-t border-[#ECE5D8] pt-2 flex justify-between font-bold text-[#0F172A] text-sm">
                      <span>Grand Total</span>
                      <span className="text-[#C81E2B]">₹1,240.00</span>
                    </div>
                  </div>
                  <div className="sm:col-span-5 rounded-2xl border border-[#ECE5D8] bg-white p-4 flex flex-col items-center gap-2 text-center">
                    <QrCodeSvg value="upi://pay?pa=gate@upi&pn=Gate%20Stall&am=1240&cu=INR" size={108} />
                    <span className="text-[10px] font-mono text-slate-500">Scan to Pay ₹1,240 via UPI</span>
                  </div>
                </div>
              )}

              {active.id === "crm" && (
                <div className="space-y-2.5">
                  {[
                    { name: "Pooja Sharma · Amanora T4", orders: "6 Orders · ₹4,890", tier: "Gold VIP", tierCls: "bg-amber-50 text-amber-800 border-amber-200" },
                    { name: "Riya Shah · Magarpatta", orders: "4 Orders · ₹3,120", tier: "Repeat", tierCls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                    { name: "Aarav Kulkarni · Kharadi", orders: "Bulk Corporate Enquiry", tier: "Warm Lead", tierCls: "bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74]/70" },
                  ].map((c) => (
                    <div key={c.name} className="p-3.5 rounded-2xl border border-[#ECE5D8] bg-white flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#0F172A] truncate">{c.name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{c.orders}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${c.tierCls}`}>
                        {c.tier}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {active.id === "finance" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-2xl bg-[#FCF7EF] border border-[#ECE5D8]">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Gross Sales</span>
                      <p className="text-lg font-black text-[#0F172A] font-mono mt-0.5">₹48,920</p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FCF7EF] border border-[#ECE5D8]">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Net Profit</span>
                      <p className="text-lg font-black text-emerald-700 font-mono mt-0.5">₹31,400</p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FCF7EF] border border-[#ECE5D8]">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Payout SLA</span>
                      <p className="text-lg font-black text-[#9A3412] font-mono mt-0.5">T+0 Day</p>
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl border border-[#ECE5D8] bg-white space-y-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-[#0F172A]">Stock Level · Silk Kurtas</span>
                      <span className="text-emerald-700">42 in Stock (70%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F5EFE4] overflow-hidden">
                      <div className="h-full w-[70%] rounded-full bg-emerald-500" />
                    </div>
                  </div>
                </div>
              )}

              {active.id === "marketing" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="aspect-square max-h-48 mx-auto w-full rounded-2xl bg-gradient-to-br from-[#E23744] via-[#EA580C] to-[#D97706] p-4 text-white flex flex-col justify-between shadow-md">
                    <span className="inline-block w-fit px-2 py-0.5 rounded-full bg-white/90 text-[#9A3412] text-[9px] font-black uppercase">
                      Weekend Flea Drop
                    </span>
                    <div>
                      <p className="font-serif font-black text-lg leading-tight">Festive Stall Offer</p>
                      <p className="text-[11px] opacity-90">Flat 20% Off · Stall A-02</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white text-[#0F172A] text-[10px] font-bold w-fit">
                      Order via Gate ↗
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <p className="font-bold text-[#0F172A]">Canva Pro Canvas Built-In</p>
                    <p className="text-[11px] text-[#57534E] leading-relaxed">
                      Switch between Stall Studio &amp; Event Studio with curved vector text, Devanagari Magic Write copy, UPI QR builder, and 2x PNG/SVG exports.
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="px-2 py-0.5 rounded-md bg-[#FCF7EF] border border-[#ECE5D8] text-[10px] font-mono font-bold text-[#9A3412]">1080×1080</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FCF7EF] border border-[#ECE5D8] text-[10px] font-mono font-bold text-[#9A3412]">9:16 Story</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FCF7EF] border border-[#ECE5D8] text-[10px] font-mono font-bold text-[#9A3412]">A5 Standee</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Frame Launch Controls */}
            <div className="px-5 py-4 border-t border-[#ECE5D8] bg-[#FCF7EF]/60 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#57534E]">
                Selected: <strong className="text-[#0F172A]">{active.title}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {active.secondaryHref && (
                  <Link href={active.secondaryHref} className={`${btnSecondary} py-2 px-3.5 text-xs`}>
                    {active.secondaryLabel}
                  </Link>
                )}
                <Link href={active.primaryHref} className={`${btnOlive} py-2 px-4 text-xs`}>
                  {active.primaryLabel}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Business Analytics Strip */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#ECE5D8] shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Real-Time Business Analytics &amp; Hourly Footfall Velocity</span>
              </div>
              <h4 className="text-lg font-black text-[#0F172A]">
                Measure Hourly Stall Velocity, Repeat Rates &amp; Peak Festival Revenue
              </h4>
              <p className="text-xs text-[#57534E] max-w-2xl">
                Automated summaries of your top-selling products, township buyer demographics, counter vs. online sales performance, and direct tax compliance.
              </p>
            </div>
            <Link href="/reports" className={`${btnPrimary} py-2.5 px-5 text-xs shrink-0 text-center`}>
              Open Analytics Dashboard →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
