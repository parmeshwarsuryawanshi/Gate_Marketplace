"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMarket } from "@/components/market-provider";

interface MenuEntry {
  label: string;
  sub?: string;
  href: string;
  external?: boolean;
  quickLink?: { label: string; href: string };
  iconPath: string;
}

const ICON_PATHS = {
  orders: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
  events: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  receipts: "M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z",
  store: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5",
  bookings: "M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z",
  pos: "M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z",
  studio: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
  ledger: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  scan: "M3 7V5a2 2 0 012-2h2m10 0h2a2 2 0 012 2v2m0 10v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2",
  shield: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  users: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197",
  tags: "M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z",
  profile: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  support: "M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z",
  chart: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
};

/**
 * Unified role-aware navbar profile menu replacing standalone Log out buttons.
 */
export function ProfileMenu() {
  const { state, events, logout } = useMarket();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const account = state.account;
  const shop = state.shop;
  const activeEventSlug = events[0]?.slug || state.customEvents[0]?.slug || "sunset-flea";

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  if (!account) {
    return (
      <div ref={rootRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={open}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
            open
              ? "bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] border-[#C81E2B] text-white shadow-sm shadow-rose-500/20"
              : "bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/85 hover:from-[#FFE4E6] hover:to-[#FDE68A]/85 border-[#FDBA74]/70 text-[#9A3412] shadow-2xs"
          }`}
          title="Log in or Register on Gate"
        >
          <svg
            className={`w-3.5 h-3.5 shrink-0 ${open ? "text-white" : "text-[#EA580C]"}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS.profile} />
          </svg>
          <span>Sign in</span>
          <svg
            className={`w-3 h-3 transition-transform ${open ? "rotate-180 text-white" : "text-[#9A3412]/70"}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.4}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-[#ECE5D8] bg-white shadow-2xl p-2.5 z-50 space-y-2"
          >
            <div className="p-3 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/85 border border-[#FDBA74]/60 space-y-2">
              <div>
                <p className="text-xs font-extrabold text-[#0F172A]">Welcome to gate.</p>
                <p className="text-[11px] text-[#57534E]">Track orders, passes &amp; manage your stall</p>
              </div>
              <Link
                href={pathname && pathname !== "/login" ? `/login?next=${encodeURIComponent(pathname)}` : "/login"}
                onClick={() => setOpen(false)}
                className="w-full inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] hover:from-[#B81D2A] hover:via-[#CB202D] hover:to-[#E11D48] px-3 py-2 text-xs font-bold text-white shadow-sm shadow-rose-500/20 transition"
              >
                Log in to Account
              </Link>
            </div>

            <div className="space-y-0.5 pt-0.5">
              <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                New to Gate? Register as
              </p>
              <Link
                href="/signup?role=customer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl hover:bg-[#FCF7EF] px-2.5 py-2 transition group"
              >
                <svg className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS.orders} />
                </svg>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0F172A] group-hover:text-[#9A3412]">Shopper Account</p>
                  <p className="text-[10px] text-slate-500 truncate">Orders, event passes &amp; receipts</p>
                </div>
              </Link>
              <Link
                href="/signup?role=seller"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl hover:bg-[#FCF7EF] px-2.5 py-2 transition group"
              >
                <svg className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS.store} />
                </svg>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0F172A] group-hover:text-[#9A3412]">Stall Owner / Merchant</p>
                  <p className="text-[10px] text-slate-500 truncate">Storefront, POS &amp; market bookings</p>
                </div>
              </Link>
              <Link
                href="/signup?role=host"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl hover:bg-[#FCF7EF] px-2.5 py-2 transition group"
              >
                <svg className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS.events} />
                </svg>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0F172A] group-hover:text-[#9A3412]">Event Host / Organizer</p>
                  <p className="text-[10px] text-slate-500 truncate">Publish flea markets, 2D CAD &amp; QR gate</p>
                </div>
              </Link>
            </div>

            <div className="border-t border-[#ECE5D8] pt-1.5 flex items-center justify-between px-2.5 py-1 text-[11px] font-bold">
              <Link href="/how-it-works" onClick={() => setOpen(false)} className="text-slate-600 hover:text-[#9A3412]">
                How Gate Works
              </Link>
              <Link href="/support" onClick={() => setOpen(false)} className="text-[#EA580C] hover:underline">
                Helpdesk
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  const role = account.role;
  const roleMeta =
    role === "admin"
      ? {
          label: "Super Admin",
          badge: "bg-rose-50 text-[#C81E2B] border-rose-200",
          avatar: "bg-gradient-to-br from-[#C81E2B] via-[#E23744] to-[#F43F5E] text-white",
        }
      : role === "host"
      ? {
          label: "Host",
          badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
          avatar: "bg-emerald-600 text-white",
        }
      : role === "seller"
      ? {
          label: "Staller",
          badge: "bg-gradient-to-r from-[#FFF1F2] to-[#FEF3C7] text-[#9A3412] border-[#FDBA74]/70",
          avatar: "bg-gradient-to-br from-[#E23744] via-[#EA580C] to-[#D97706] text-white",
        }
      : {
          label: "Shopper",
          badge: "bg-amber-50 text-amber-800 border-amber-200",
          avatar: "bg-gradient-to-br from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] text-[#9A3412] border border-[#FDBA74]/70",
        };

  const roleEntries: MenuEntry[] =
    role === "admin"
      ? [
          { label: "Super Admin Desk", sub: "Executive GMV & platform pulse", href: "/admin?tab=overview", iconPath: ICON_PATHS.shield },
          {
            label: "Stallers KYC & Directory",
            href: "/admin?tab=stallers",
            quickLink: { label: "Hosters", href: "/admin?tab=hosters" },
            iconPath: ICON_PATHS.store,
          },
          { label: "Customer Accounts", href: "/admin?tab=customers", iconPath: ICON_PATHS.users },
          { label: "Taxonomy & Plans", href: "/admin?tab=taxonomy", iconPath: ICON_PATHS.tags },
          {
            label: "Audits & Ticket Triage",
            href: "/admin?tab=audits",
            quickLink: { label: "Reports", href: "/reports" },
            iconPath: ICON_PATHS.chart,
          },
        ]
      : role === "host"
      ? [
          { label: "Host Desk & Markets", sub: "Scheduled fleas & occupancy", href: "/host", iconPath: ICON_PATHS.events },
          { label: "Create Event / 2D CAD", href: "/host/new", iconPath: ICON_PATHS.studio },
          { label: "Full Event Management Suite", href: "/events/manage", iconPath: ICON_PATHS.chart },
          { label: "Live Turnstile QR Scanner", href: `/events/${activeEventSlug}/scan`, iconPath: ICON_PATHS.scan },
          { label: "Organizer Profile & Bank KYC", href: "/host/profile", iconPath: ICON_PATHS.store },
          {
            label: "Event Broadcast & Ops",
            href: `/events/${activeEventSlug}/admin`,
            quickLink: { label: "Reports", href: "/reports" },
            iconPath: ICON_PATHS.orders,
          },
        ]
      : role === "seller"
      ? [
          { label: "Stall Hub & Orders", sub: "Live orders & storefront overview", href: "/sell", iconPath: ICON_PATHS.store },
          {
            label: "View My Live Storefront",
            href: `/store/${shop?.slug || "stall"}`,
            external: true,
            iconPath: ICON_PATHS.events,
          },
          { label: "Flea Bookings & Standees", href: "/bookings", iconPath: ICON_PATHS.bookings },
          {
            label: "POS Register & Products",
            href: "/pos",
            quickLink: { label: "Products", href: "/products" },
            iconPath: ICON_PATHS.pos,
          },
          {
            label: "Creative & Website Studio",
            href: "/marketing",
            quickLink: { label: "Website", href: "/studio" },
            iconPath: ICON_PATHS.studio,
          },
          {
            label: "Finance Ledger & CRM",
            href: "/finance",
            quickLink: { label: "Customers", href: "/crm/customers" },
            iconPath: ICON_PATHS.ledger,
          },
        ]
      : [
          { label: "My Orders & Tracking", sub: "Live courier status & returns", href: "/orders", iconPath: ICON_PATHS.orders },
          { label: "Event Passes & Check-In", sub: "Booked fleas & walk-in QR", href: "/events", iconPath: ICON_PATHS.events },
          {
            label: "Receipts & Spend History",
            href: "/receipts",
            quickLink: { label: "Reports", href: "/reports" },
            iconPath: ICON_PATHS.receipts,
          },
        ];

  const firstName = account.name?.split(" ")[0] || "Account";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
          open
            ? "bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border-[#FDBA74] text-[#9A3412] shadow-2xs"
            : "bg-[#FCF7EF] hover:bg-gradient-to-r hover:from-[#FFF1F2] hover:to-[#FFF7ED] border-[#ECE5D8] text-[#0F172A]"
        }`}
        title={`${account.name} · ${roleMeta.label}`}
      >
        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black uppercase shrink-0 ${roleMeta.avatar}`}>
          {account.name?.charAt(0) || "G"}
        </span>
        <span className="hidden md:inline max-w-[90px] truncate">{firstName}</span>
        <svg
          className={`w-3.5 h-3.5 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-[#ECE5D8] bg-white shadow-2xl p-2 z-50 space-y-1.5"
        >
          {/* Top Identity Card */}
          <div className="p-3 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/85 border border-[#FDBA74]/60 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black uppercase shrink-0 shadow-2xs ${roleMeta.avatar}`}>
              {account.name?.slice(0, 2) || "GT"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#0F172A] truncate">{account.name}</p>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${roleMeta.badge}`}>
                  {roleMeta.label}
                </span>
              </div>
              <p className="text-[11px] text-[#57534E] truncate mt-0.5">
                {account.email} · {account.city || "Pune"}
              </p>
            </div>
          </div>

          {/* Role Workspace & History Links */}
          <div className="py-1 space-y-0.5">
            {roleEntries.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-1 rounded-xl hover:bg-[#FCF7EF] transition px-2.5 py-1.5 group"
              >
                <Link
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noreferrer" : undefined}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 min-w-0 flex-1"
                >
                  <svg
                    className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] shrink-0 transition-colors"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.85}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d={item.iconPath} />
                  </svg>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F172A] group-hover:text-[#9A3412] truncate">
                      {item.label}
                      {item.external ? " ↗" : ""}
                    </p>
                    {item.sub && <p className="text-[10px] text-slate-500 truncate">{item.sub}</p>}
                  </div>
                </Link>
                {item.quickLink && (
                  <Link
                    href={item.quickLink.href}
                    onClick={() => setOpen(false)}
                    className="px-2 py-0.5 rounded-lg bg-[#F5EFE4] hover:bg-[#FFEDD5] text-[10px] font-bold text-[#9A3412] border border-[#ECE5D8] shrink-0"
                  >
                    {item.quickLink.label}
                  </Link>
                )}
              </div>
            ))}
          </div>

          {/* Profile, Settings & Support */}
          <div className="border-t border-[#ECE5D8] pt-1.5 space-y-0.5">
            <div className="flex items-center justify-between gap-1 rounded-xl hover:bg-[#FCF7EF] transition px-2.5 py-1.5 group">
              <Link href="/account" onClick={() => setOpen(false)} className="flex items-center gap-2.5 min-w-0 flex-1">
                <svg
                  className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.85}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS.profile} />
                </svg>
                <span className="text-xs font-bold text-[#0F172A] group-hover:text-[#9A3412]">Profile &amp; Personal Info</span>
              </Link>
              <Link
                href="/account#settings"
                onClick={() => setOpen(false)}
                className="px-2 py-0.5 rounded-lg bg-[#F5EFE4] hover:bg-[#FFEDD5] text-[10px] font-bold text-[#9A3412] border border-[#ECE5D8] shrink-0"
              >
                Settings
              </Link>
            </div>

            {role === "seller" && (
              <Link
                href="/team"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl hover:bg-[#FCF7EF] transition px-2.5 py-1.5 group"
              >
                <svg
                  className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.85}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS.users} />
                </svg>
                <span className="text-xs font-bold text-[#0F172A] group-hover:text-[#9A3412]">Team &amp; Staff Roles</span>
              </Link>
            )}

            <Link
              href="/support"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl hover:bg-[#FCF7EF] transition px-2.5 py-1.5 group"
            >
              <svg
                className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.85}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS.support} />
              </svg>
              <span className="text-xs font-bold text-[#0F172A] group-hover:text-[#9A3412]">Help &amp; Support</span>
            </Link>
          </div>

          {/* Bottom Log Out Action */}
          <div className="border-t border-[#ECE5D8] pt-1.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void logout();
              }}
              className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 transition cursor-pointer"
            >
              <svg className="w-4 h-4 text-rose-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
