"use client";

import { useMarket } from "./market-provider";
import { BrandLogo } from "./brand-logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

export function SiteFooter() {
  const pathname = usePathname();
  const { state, logout } = useMarket();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // During SSR or on homepage, shop boutiques & dashboard, never render to eliminate double-footer
  if (!mounted || !pathname) return null;

  const isExcludedRoute =
    pathname === "/" ||
    pathname.startsWith("/shops") ||
    pathname.startsWith("/store") ||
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

  return (
    <footer className="relative mt-40 sm:mt-44 border-t border-[#ECE5D8] bg-[#FCF7EF] text-slate-700">
      {/* Protruding Top Semicircle Gate Crown */}
      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[120px] sm:-top-[144px] w-[240px] sm:w-[288px] h-[120px] sm:h-[144px] rounded-t-full bg-[#FCF7EF] border-t border-l border-r border-[#ECE5D8] flex flex-col items-center justify-end pb-3.5 px-5 z-10">
        <div className="pointer-events-none absolute inset-x-3 top-3 bottom-0 rounded-t-full border-t border-l border-r border-dashed border-[#FDBA74]/60" />
        <div className="pointer-events-auto relative z-10 flex flex-col items-center text-center gap-1">
          <Link href="/" className="inline-flex items-center">
            <BrandLogo variant="lockup" size="md" />
          </Link>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A3412]">
            Every market, open all year.
          </span>
        </div>
        <div className="absolute -bottom-[2px] inset-x-0 h-[3px] bg-[#FCF7EF]" />
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-14 pb-10 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#9A3412]">
              Local Commerce Ecosystem
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 max-w-xs">
              Complete digital commerce, marketplace, and event ecosystem. Buy from verified artisan stalls, book event passes, and scale your business digitally.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">SHOPPERS</h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><Link href="/" className="hover:text-[#E23744] transition">Explore Marketplace</Link></li>
              <li><Link href="/shops" className="hover:text-[#E23744] transition">Artisan Stalls &amp; Boutiques</Link></li>
              <li><Link href="/events" className="hover:text-[#E23744] transition">Weekend Fleas &amp; Expos</Link></li>
              <li><Link href="/orders" className="hover:text-[#E23744] transition">Track My Order</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">BUSINESSES &amp; STALLERS</h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><Link href="/sell" className="hover:text-[#E23744] transition">Staller Dashboard &amp; P&amp;L</Link></li>
              <li><Link href="/products" className="hover:text-[#E23744] transition">Products &amp; Categories</Link></li>
              <li><Link href="/inventory" className="hover:text-[#E23744] transition">Central Inventory &amp; Stock</Link></li>
              <li><Link href="/pos" className="hover:text-[#E23744] transition">Retail POS Register</Link></li>
              <li><Link href="/studio" className="hover:text-[#E23744] transition">75-Section Website Studio</Link></li>
              <li><Link href="/marketing" className="hover:text-[#E23744] transition">Canva Creative Studio</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">EVENT ORGANIZERS</h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><Link href="/host" className="hover:text-[#E23744] transition">Interactive Floor Planner</Link></li>
              <li><Link href="/events" className="hover:text-[#E23744] transition">Publish Market Dates</Link></li>
              <li><Link href="/admin" className="hover:text-[#E23744] transition">Platform Governance</Link></li>
              <li><Link href="/support" className="hover:text-[#E23744] transition">Helpdesk &amp; Support</Link></li>
              {state.account && (
                <li>
                  <button type="button" onClick={() => void logout()} className="text-[#E23744] hover:underline font-bold transition">
                    Log out of session
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#ECE5D8] flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
          <p>© 2026 Gate Platform Technologies. Built for modern local commerce.</p>
          <p className="text-slate-500">Pune Townships · Magarpatta · Amanora · Kharadi · Kothrud · Baner</p>
        </div>
      </div>
    </footer>
  );
}
