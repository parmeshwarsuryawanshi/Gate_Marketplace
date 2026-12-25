"use client";

import { useMarket } from "@/components/market-provider";
import { BrandLogo } from "@/components/brand-logo";
import { ProfileMenu } from "@/components/profile-menu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

export function SiteHeader() {
  const pathname = usePathname();
  const { state } = useMarket();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // During SSR or on homepage & dashboard routes, never render to eliminate double-navbar
  if (!mounted || !pathname) return null;

  const isExcludedRoute =
    pathname === "/" ||
    (pathname.startsWith("/shops/") && pathname !== "/shops") ||
    pathname.startsWith("/sell") ||
    pathname.startsWith("/inventory") ||
    pathname.startsWith("/pos") ||
    pathname.startsWith("/products") ||
    pathname.startsWith("/finance") ||
    pathname.startsWith("/team") ||
    pathname.startsWith("/crm") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/studio") ||
    pathname.startsWith("/marketing") ||
    pathname.startsWith("/host/new");

  if (isExcludedRoute) return null;

  const role = state.account?.role ?? "customer";
  const searchAction = role === "seller" || role === "host" ? "/events" : "/shops";
  const links = navFor(role, Boolean(state.account));

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 text-slate-900 backdrop-blur-md shadow-2xs">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 py-3">
        {/* Brand Logo */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center group transition hover:opacity-95">
            <BrandLogo variant="lockup" size="md" />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-bold text-slate-700 md:flex">
            {links.map((link) => (
              <Nav key={link.href} href={link.href} pathname={pathname} label={link.label} />
            ))}
          </nav>
        </div>

        {/* Global Marketplace Search */}
        <form action={searchAction} className="hidden sm:block min-w-0 max-w-sm flex-1">
          <div className="relative">
            <input
              name="q"
              placeholder="Search products, stalls, flea markets..."
              className="h-10 w-full rounded-full border border-slate-300 bg-slate-50 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/20 transition"
              aria-label="Search"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </form>

        {/* User Account / Navigation */}
        <div className="flex shrink-0 items-center gap-3">
          <ProfileMenu />
        </div>
      </div>

      {/* Mobile nav bar */}
      <nav className="flex gap-4 overflow-x-auto border-t border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 md:hidden bg-slate-50">
        {links.map((link) => (
          <Nav key={link.href} href={link.href} pathname={pathname} label={link.label} />
        ))}
      </nav>
    </header>
  );
}

function navFor(role: string, signedIn: boolean) {
  if (!signedIn || role === "customer") {
    return [
      { href: "/shops", label: "Stalls & Brands" },
      { href: "/events", label: "Flea Markets & Events" },
      { href: "/sell", label: "Seller Platform" },
      { href: "/host", label: "Host an Event" },
    ];
  }
  if (role === "seller") {
    return [
      { href: "/sell", label: "Stall Dashboard" },
      { href: "/inventory", label: "Inventory" },
      { href: "/pos", label: "Retail POS" },
      { href: "/events", label: "Apply to Fleas" },
    ];
  }
  return [
    { href: "/host", label: "Host Desk" },
    { href: "/events", label: "Market Dates" },
    { href: "/shops", label: "Stall Roster" },
  ];
}

function Nav({ href, pathname, label }: { href: string; pathname: string; label: string }) {
  const active = pathname === href;
  return (
    <Link
      href={href}
      className={`transition whitespace-nowrap ${
        active ? "text-[#E23744] font-extrabold" : "text-slate-700 hover:text-slate-950"
      }`}
    >
      {label}
    </Link>
  );
}
