"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

interface AuthShellProps {
  mode: "login" | "signup";
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const HIGHLIGHTS = [
  {
    title: "For Neighbourhood Shoppers",
    desc: "Browse local flea stalls, pay on arrival or via UPI, and carry instant QR entry passes.",
    badge: "Shopper",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    iconPath: "M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z",
  },
  {
    title: "For Stall Owners & Makers",
    desc: "Launch a 75-section storefront, book stalls on live CAD floor maps & print 5×7 UPI standees.",
    badge: "Staller",
    badgeClass: "bg-gradient-to-r from-[#FFF1F2] to-[#FEF3C7] text-[#9A3412] border-[#FDBA74]/70",
    iconPath: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5",
  },
  {
    title: "For Event Hosts & Curators",
    desc: "Design 2D venue blueprints, automate 30/70 GST stall billing, and scan gates offline.",
    badge: "Host",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    iconPath: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  },
];

/**
 * Shared Warm Bazaar Cream split authentication layout for /login and /signup.
 */
export function AuthShell({ mode, title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#FCF7EF] text-[#0F172A] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle Warm Marigold Ambient Wash */}
      <div className="absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-[#FFF1F2]/70 via-[#FFF7ED]/50 to-transparent pointer-events-none" />

      <div className="relative z-10 mx-auto max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Editorial Brand & Platform Highlights Column */}
        <div className="lg:col-span-5 space-y-6 lg:pt-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center group">
              <BrandLogo variant="lockup" size="lg" />
            </Link>
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-[#ECE5D8] px-3 py-1 text-[11px] font-bold text-[#9A3412] shadow-2xs ml-3">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
              <span>Every market, open all year.</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
              {subtitle}
            </p>
          </div>

          <div className="hidden lg:block space-y-3">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#ECE5D8] bg-white/90 p-4 shadow-2xs flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border border-[#FDBA74]/60 text-[#9A3412] flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={item.iconPath} />
                  </svg>
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0F172A]">{item.title}</p>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${item.badgeClass}`}>
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#57534E] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-4 text-[11px] font-semibold text-slate-500 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              256-Bit SSL Session
            </span>
            <span>·</span>
            <span>Pune Flea &amp; Commerce Network</span>
          </div>
        </div>

        {/* Right Crisp Authentication Card */}
        <div className="lg:col-span-7 w-full">
          <div className="rounded-3xl border border-[#ECE5D8] bg-white p-6 sm:p-8 shadow-sm space-y-5">
            {/* Top Mode Switcher: Log in <-> Register */}
            <div className="grid grid-cols-2 rounded-2xl bg-[#F5EFE4] p-1 border border-[#ECE5D8] text-xs font-bold">
              <Link
                href="/login"
                className={`py-2.5 rounded-xl text-center transition ${
                  mode === "login"
                    ? "bg-white text-[#0F172A] shadow-xs border border-[#ECE5D8]/60"
                    : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className={`py-2.5 rounded-xl text-center transition ${
                  mode === "signup"
                    ? "bg-white text-[#0F172A] shadow-xs border border-[#ECE5D8]/60"
                    : "text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                Create Account
              </Link>
            </div>

            {children}

            <div className="pt-4 border-t border-[#ECE5D8] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>Encrypted Gate Session</span>
              </span>
              <Link href="/support" className="font-semibold text-[#9A3412] hover:underline">
                Need help signing in?
              </Link>
            </div>
          </div>

          {footer && <div className="mt-5 text-center">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
