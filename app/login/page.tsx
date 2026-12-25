"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getSnapshot, postJson } from "@/components/market-store";
import { AuthShell } from "@/components/auth-shell";
import { Note, btnPrimary, field } from "@/components/ui";

const DEMO_ACCOUNTS = [
  {
    role: "seller",
    title: "Stall Owner / Merchant",
    email: "kaju@gate.test",
    desc: "Manage storefront, incoming orders, POS & P&L",
    badge: "Staller Hub",
    badgeColor: "bg-gradient-to-r from-[#FFF1F2] to-[#FEF3C7] text-[#9A3412] border-[#FDBA74]/70",
    iconColor: "text-[#EA580C]",
    iconBg: "bg-gradient-to-br from-[#FFF1F2] to-[#FEF3C7] border-[#FDBA74]/60",
    iconPath: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4",
  },
  {
    role: "host",
    title: "Event Host / Organizer",
    email: "amanora@gate.test",
    desc: "Manage market dates, 2D CAD floor plans & stalls",
    badge: "Organizer",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    iconColor: "text-emerald-700",
    iconBg: "bg-emerald-50 border-emerald-200",
    iconPath: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  },
  {
    role: "customer",
    title: "Customer / Shopper",
    email: "riya@gate.test",
    desc: "Order from local stalls & track QR passes",
    badge: "Shopper",
    badgeColor: "bg-amber-50 text-amber-800 border-amber-200",
    iconColor: "text-amber-700",
    iconBg: "bg-amber-50 border-amber-200",
    iconPath: "M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z",
  },
  {
    role: "admin",
    title: "Platform Administrator",
    email: "admin@gate.test",
    desc: "Central platform governance, KYC & taxonomy",
    badge: "Super Admin",
    badgeColor: "bg-rose-50 text-[#C81E2B] border-rose-200",
    iconColor: "text-[#C81E2B]",
    iconBg: "bg-rose-50 border-rose-200",
    iconPath: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  },
] as const;

const DEMO_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_DEMO === "true" ||
  (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_ENABLE_DEMO !== "false");

function safeNextPath(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  return trimmed;
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-64px)] bg-[#FCF7EF] px-5 py-16 text-center text-xs text-slate-500">
          Loading sign-in…
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const [noteType, setNoteType] = useState<"success" | "warning" | "error">("success");
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<"standard" | "demo">("standard");

  function routeUser(role: string) {
    if (nextPath) {
      const isCustomerRoute =
        nextPath.startsWith("/receipts") ||
        nextPath.startsWith("/orders") ||
        nextPath.startsWith("/account") ||
        nextPath.startsWith("/marketplace");
      if (role === "customer" || !isCustomerRoute) {
        router.push(nextPath);
        return;
      }
    }
    const snap = getSnapshot();
    if (role === "admin") router.push("/admin");
    else if (snap.activeOrganization?.slug && (role === "seller" || role === "host" || (snap.myOrganizations?.length ?? 0) > 0)) {
      router.push(`/workspace/${snap.activeOrganization.slug}`);
    } else if (role === "seller") router.push("/sell");
    else if (role === "host") router.push("/host");
    else router.push("/");
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setNoteType("error");
      setNote("Please enter your email and password.");
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const result = await postJson("/api/auth", { kind: "login", email, password });
      setNoteType(result.ok ? "success" : "error");
      setNote(result.message);
      if (result.ok) {
        routeUser(getSnapshot().role);
      }
    } catch {
      setNoteType("error");
      setNote("Unable to reach authentication server. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickDemoLogin(mail: string) {
    setEmail(mail);
    setPassword("gate123");
    setBusy(true);
    setNote(null);
    try {
      const result = await postJson("/api/auth", { kind: "login", email: mail, password: "gate123" });
      setNoteType(result.ok ? "success" : "error");
      setNote(result.message);
      if (result.ok) {
        routeUser(getSnapshot().role);
      }
    } catch {
      setNoteType("error");
      setNote("Demo sign-in failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      mode="login"
      title="Welcome back to Gate"
      subtitle="Sign in with your account or launch a 1-click demo session to explore Shopper, Staller, Host, and Admin portals."
      footer={
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-500">
          <Link
            href={nextPath ? `/signup?role=seller&next=${encodeURIComponent(nextPath)}` : "/signup?role=seller"}
            className="text-[#9A3412] font-bold hover:underline"
          >
            Open a Stall
          </Link>
          <span>·</span>
          <Link
            href={nextPath ? `/signup?role=host&next=${encodeURIComponent(nextPath)}` : "/signup?role=host"}
            className="hover:text-[#0F172A]"
          >
            Host Events
          </Link>
          <span>·</span>
          <Link
            href={nextPath ? `/signup?role=customer&next=${encodeURIComponent(nextPath)}` : "/signup?role=customer"}
            className="hover:text-[#0F172A]"
          >
            Shopper Account
          </Link>
        </div>
      }
    >
      {DEMO_ENABLED && (
        <div className="flex rounded-xl bg-[#FCF7EF] p-1 border border-[#ECE5D8] text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("standard")}
            className={`flex-1 py-2 rounded-lg transition cursor-pointer ${
              activeTab === "standard"
                ? "bg-white text-[#0F172A] shadow-2xs border border-[#ECE5D8]/60"
                : "text-slate-600 hover:text-[#0F172A]"
            }`}
          >
            Email &amp; Password
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("demo")}
            className={`flex-1 py-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "demo"
                ? "bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] text-[#9A3412] border border-[#FDBA74]/70 shadow-2xs"
                : "text-slate-600 hover:text-[#0F172A]"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>1-Click Demo Roles</span>
          </button>
        </div>
      )}

      {!DEMO_ENABLED || activeTab === "standard" ? (
        <form className="space-y-4" onSubmit={handleLogin}>
          {/* Email Input */}
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@business.com"
                className={`${field} border-[#ECE5D8] bg-[#FCF7EF] focus:bg-white pl-10 h-11 text-sm`}
              />
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                </svg>
              </div>
            </div>
          </div>

          {/* Password Input with Visibility Toggle */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[#0F172A]">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setNoteType("warning");
                  setNote("Demo password for all *.test accounts is: gate123");
                }}
                className="text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`${field} border-[#ECE5D8] bg-[#FCF7EF] focus:bg-white pl-10 pr-10 h-11 text-sm`}
              />
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Remember Me & Quick Switch to Demo */}
          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-[#ECE5D8] accent-[#E23744]"
              />
              <span className="text-xs text-slate-600 select-none font-medium">Keep me signed in</span>
            </label>
            <button
              type="button"
              onClick={() => setActiveTab("demo")}
              className="text-[11px] font-bold text-[#9A3412] hover:underline cursor-pointer"
            >
              Try demo accounts →
            </button>
          </div>

          <button type="submit" disabled={busy} className={`${btnPrimary} w-full h-11 text-sm mt-1`}>
            {busy ? (
              <span className="inline-flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Authenticating…</span>
              </span>
            ) : (
              <span>Sign In to Gate</span>
            )}
          </button>

          <Note type={noteType}>{note}</Note>
        </form>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-[#57534E] leading-relaxed">
            Pick a role to sign in instantly with pre-loaded Pune stalls, market plans, and sample orders:
          </p>

          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={busy}
                onClick={() => handleQuickDemoLogin(acc.email)}
                className="w-full text-left p-3 rounded-2xl border border-[#ECE5D8] bg-[#FCF7EF]/60 hover:bg-gradient-to-r hover:from-[#FFF1F2] hover:to-[#FFF7ED] hover:border-[#FDBA74] transition flex items-center justify-between group disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${acc.iconBg}`}>
                    <svg className={`w-5 h-5 ${acc.iconColor}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                      <path strokeLinecap="round" strokeLinejoin="round" d={acc.iconPath} />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs text-[#0F172A] group-hover:text-[#9A3412] transition-colors">
                        {acc.title}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${acc.badgeColor}`}>
                        {acc.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">{acc.desc}</p>
                  </div>
                </div>
                <svg className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] group-hover:translate-x-0.5 transition shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ))}
          </div>

          <Note type={noteType}>{note}</Note>
        </div>
      )}
    </AuthShell>
  );
}
