"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { postJson } from "@/components/market-store";
import { AuthShell } from "@/components/auth-shell";
import { Note, btnPrimary, btnOlive, field } from "@/components/ui";
import { inr } from "@/lib/format";
import { HOST_SITE_FEE, STALL_SITE_FEE } from "@/lib/money";
import type { Role } from "@/lib/types";

const PUNE_AREAS = ["Hadapsar", "Koregaon Park", "Baner", "Viman Nagar", "Kothrud", "Wakad"];

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-64px)] bg-[#FCF7EF] px-5 py-16 text-center text-xs text-slate-500">
          Loading registration form…
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}

function safeNextPath(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  return trimmed;
}

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get("role");
  const nextPath = safeNextPath(params.get("next"));

  const [role, setRole] = useState<Role>(
    requested === "seller" || requested === "host" ? requested : "customer"
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("Hadapsar");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [noteType, setNoteType] = useState<"success" | "warning" | "error">("success");

  useEffect(() => {
    if (requested === "seller" || requested === "host" || requested === "customer") {
      setRole(requested);
    }
  }, [requested]);

  const cleanPhone = phone.replace(/\D/g, "").slice(0, 10);
  const passwordStrength =
    password.length === 0
      ? null
      : password.length < 6
      ? { label: "Too short (min 6 chars)", bar: "w-1/3 bg-rose-500", text: "text-rose-600" }
      : password.length < 10
      ? { label: "Good password", bar: "w-2/3 bg-amber-500", text: "text-amber-700" }
      : { label: "Strong password", bar: "w-full bg-emerald-500", text: "text-emerald-700" };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setNoteType("error");
      setNote("Please enter your full name or business name.");
      return;
    }
    if (!email.includes("@")) {
      setNoteType("error");
      setNote("Please enter a valid email address.");
      return;
    }
    if (cleanPhone.length !== 10) {
      setNoteType("error");
      setNote("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (password.length < 6) {
      setNoteType("error");
      setNote("Use a password of at least 6 characters.");
      return;
    }

    setBusy(true);
    setNote(null);
    try {
      const result = await postJson("/api/auth", {
        kind: "signup",
        name: name.trim(),
        email: email.trim(),
        phone: cleanPhone,
        area: area.trim() || "Hadapsar",
        password,
        role,
      });
      setNoteType(result.ok ? "success" : "error");
      setNote(result.message);
      if (result.ok) {
        router.push(nextPath || (role === "seller" ? "/sell" : role === "host" ? "/host" : "/"));
      }
    } catch {
      setNoteType("error");
      setNote("Unable to create account right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const roleCards = [
    { id: "customer" as const, label: "Shopper", sub: "Free passes & orders" },
    { id: "seller" as const, label: "Stall Owner", sub: `${inr(STALL_SITE_FEE)} once` },
    { id: "host" as const, label: "Event Host", sub: `${inr(HOST_SITE_FEE)} once` },
  ];

  return (
    <AuthShell
      mode="signup"
      title="Join Pune's local market network"
      subtitle={
        role === "seller"
          ? `Launch your digital stall storefront, POS register, and Canva Creative Studio (${inr(STALL_SITE_FEE)} one-time setup recorded by Gate, never charged upfront).`
          : role === "host"
          ? `Publish flea dates, design interactive 2D CAD stall maps, and check visitors in offline (${inr(HOST_SITE_FEE)} setup recorded on portal).`
          : "Browse verified neighbourhood stalls, reserve free flea passes, and pay on arrival or via UPI."
      }
      footer={
        <p className="text-xs text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-[#9A3412] hover:underline">
            Sign in instead →
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={(event) => void submit(event)}>
        {/* Role Selector Cards */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            Choose Account Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {roleCards.map((rc) => {
              const active = role === rc.id;
              return (
                <button
                  key={rc.id}
                  type="button"
                  onClick={() => setRole(rc.id)}
                  className={`rounded-2xl border p-2.5 text-left transition cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border-[#FDBA74] shadow-2xs"
                      : "bg-[#FCF7EF]/60 border-[#ECE5D8] hover:bg-white"
                  }`}
                >
                  <p className={`text-xs font-extrabold ${active ? "text-[#9A3412]" : "text-[#0F172A]"}`}>
                    {rc.label}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5 truncate">{rc.sub}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Name + Phone Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              {role === "seller" ? "Stall / Brand Name" : role === "host" ? "Organization Name" : "Full Name"}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={role === "seller" ? "e.g. Kaju Katli Co" : role === "host" ? "e.g. Amanora Events" : "Your name"}
              className={`${field} border-[#ECE5D8] bg-[#FCF7EF] focus:bg-white h-10 text-sm`}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              10-Digit Mobile
            </label>
            <input
              type="tel"
              required
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9822001100"
              className={`${field} border-[#ECE5D8] bg-[#FCF7EF] focus:bg-white h-10 text-sm font-mono`}
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Email Address
          </label>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className={`${field} border-[#ECE5D8] bg-[#FCF7EF] focus:bg-white h-10 text-sm`}
          />
        </div>

        {/* Neighbourhood Area with Quick Pick Chips */}
        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Neighbourhood in Pune
          </label>
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Hadapsar"
            className={`${field} border-[#ECE5D8] bg-[#FCF7EF] focus:bg-white h-10 text-sm`}
          />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {PUNE_AREAS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setArea(a)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                  area.toLowerCase() === a.toLowerCase()
                    ? "bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412]"
                    : "bg-[#FCF7EF] border-[#ECE5D8] text-slate-600 hover:bg-white"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        {/* Password with Visibility Toggle & Live Strength Bar */}
        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className={`${field} border-[#ECE5D8] bg-[#FCF7EF] focus:bg-white pr-10 h-10 text-sm`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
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
          {passwordStrength && (
            <div className="mt-1.5 space-y-1">
              <div className="h-1.5 rounded-full bg-[#F5EFE4] overflow-hidden">
                <div className={`h-full rounded-full transition-all ${passwordStrength.bar}`} />
              </div>
              <p className={`text-[10px] font-bold ${passwordStrength.text}`}>{passwordStrength.label}</p>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className={`${role === "seller" || role === "host" ? btnOlive : btnPrimary} w-full h-11 text-sm mt-1`}
        >
          {busy
            ? "Creating account…"
            : role === "seller"
            ? "Launch My Stall Account"
            : role === "host"
            ? "Create Event Host Account"
            : "Create Shopper Account"}
        </button>

        <Note type={noteType}>{note}</Note>
      </form>
    </AuthShell>
  );
}
