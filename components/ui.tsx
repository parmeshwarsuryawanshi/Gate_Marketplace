import React from "react";
import type { BookingStatus, Theme } from "@/lib/types";

export const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50 select-none cursor-pointer";

export const btnPrimary = `${btn} bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] text-white shadow-sm shadow-rose-500/20 hover:from-[#B81D2A] hover:via-[#CB202D] hover:to-[#E11D48] active:scale-[0.98]`;
export const btnSecondary = `${btn} bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/75 text-[#9A3412] border border-[#FDBA74]/60 hover:from-[#FFE4E6] hover:via-[#FFEDD5] hover:to-[#FDE68A]/80 shadow-2xs active:scale-[0.98]`;
export const btnOlive = `${btn} bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white shadow-sm shadow-orange-500/20 hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] active:scale-[0.98]`;
export const btnOutline = `${btn} border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50 hover:border-[#E23744] active:scale-[0.98]`;
export const btnGhost = `${btn} text-[#0F172A] hover:bg-slate-100 active:scale-[0.98]`;
export const btnDanger = `${btn} bg-[#E23744] text-white shadow-xs hover:bg-[#CB202D] active:scale-[0.98]`;
export const btnAccent = btnPrimary;

export const btnBackPill =
  "group inline-flex items-center justify-center gap-1.5 rounded-full border border-[#ECE5D8] bg-[#FCF7EF] px-3.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-2xs transition-all duration-150 hover:border-[#E23744]/40 hover:bg-white hover:text-[#E23744] active:scale-[0.98] cursor-pointer select-none";
export const btnForwardPill =
  "group inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-rose-500/20 transition-all duration-150 hover:from-[#B81D2A] hover:via-[#CB202D] hover:to-[#E11D48] active:scale-[0.98] cursor-pointer select-none";
export const btnForwardLink =
  "group inline-flex items-center gap-1 text-xs font-bold text-[#E23744] transition-colors hover:text-[#C81E2B] cursor-pointer";

export function ArrowLeftIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      className={`${className} shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2.25}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

export function ArrowRightIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      className={`${className} shrink-0 transition-transform duration-150 group-hover:translate-x-0.5`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2.25}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  );
}

export function TruckIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={`${className} shrink-0`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"
      />
    </svg>
  );
}

export function StorefrontIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={`${className} shrink-0`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z"
      />
    </svg>
  );
}

export const field =
  "w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/20 outline-none transition";

export function chip(active: boolean) {
  return active
    ? "shrink-0 rounded-2xl bg-[#E23744] px-4 py-2 text-xs font-semibold text-white shadow-xs"
    : "shrink-0 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-100 transition";
}

export function Note({ children, type = "success" }: { children: string | null; type?: "success" | "warning" | "error" }) {
  if (!children) return null;
  const colorMap = {
    success: "bg-emerald-50 text-[#059669] border-emerald-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
    error: "bg-rose-50 text-[#E23744] border-rose-200",
  };
  return (
    <p role="status" className={`mt-3 rounded-xl border px-3.5 py-2.5 text-sm leading-5 font-medium ${colorMap[type]}`}>
      {children}
    </p>
  );
}

export function dye(_theme: Theme) {
  return "bg-[#E23744]";
}

export function statusClass(status: BookingStatus) {
  switch (status) {
    case "confirmed":
      return "bg-emerald-50 text-[#059669] border border-emerald-200 font-medium";
    case "pending_approval":
      return "bg-amber-50 text-amber-800 border border-amber-200 font-medium";
    case "payment_due":
      return "bg-red-50 text-[#E23744] border border-red-200 font-medium";
    case "waitlist":
      return "bg-slate-100 text-[#0F172A] border border-slate-300 font-medium";
    case "cancelled":
    case "declined":
      return "bg-rose-50 text-[#E23744] border border-rose-200 font-medium";
    default:
      return "bg-slate-100 text-slate-700 border border-slate-200 font-medium";
  }
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition hover:border-[#E23744]/50 ${className}`}>
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: "primary" | "success" | "warning" | "danger" | "neutral" | "olive";
}) {
  const styles = {
    primary: "bg-red-50 text-[#E23744] border-red-200",
    success: "bg-emerald-50 text-[#059669] border-emerald-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
    danger: "bg-rose-50 text-[#E23744] border-rose-200",
    neutral: "bg-slate-100 text-[#0F172A] border-[#E2E8F0]",
    olive: "bg-[#0F172A] text-white border-[#0F172A]",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[variant]}`}>
      {children}
    </span>
  );
}
