"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { BrandLogo, DoorwayGMark } from "@/components/brand-logo";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function DashboardLayout({ children, title, subtitle, actions }: DashboardLayoutProps) {
  const pathname = usePathname();
  const { state } = useMarket();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const shop = state.shop;
  const currentRole = state.account?.role ?? state.role;
  const isAdmin = currentRole === "admin" || pathname.startsWith("/admin");
  const isHost = (currentRole === "host" || pathname.startsWith("/host")) && !isAdmin;

  // 1. SUPER ADMIN NAVIGATION (Only for Platform Governance & All Tenants)
  const adminNavigationGroups = [
    {
      group: "Enterprise Governance",
      items: [
        {
          name: "Platform Executive Overview",
          href: "/admin?tab=overview",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          ),
        },
        {
          name: "Stall Businesses & KYC",
          href: "/admin?tab=stallers",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          ),
        },
        {
          name: "Hoster Organizations",
          href: "/admin?tab=hosters",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          ),
        },
      ],
    },
    {
      group: "Platform Directory & Taxonomy",
      items: [
        {
          name: "Customer Accounts",
          href: "/admin?tab=customers",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ),
        },
        {
          name: "Marketplace Taxonomy",
          href: "/admin?tab=taxonomy",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
          ),
        },
      ],
    },
    {
      group: "Financials & Monetization",
      items: [
        {
          name: "Revenue & SaaS Plans",
          href: "/admin?tab=metering",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
        },
        {
          name: "Audits & Complaints",
          href: "/admin?tab=audits",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          ),
        },
      ],
    },
  ];

  // 2. EVENT HOSTER NAVIGATION (For Organizers managing flea markets & venues)
  const hostNavigationGroups = [
    {
      group: "Event Operations",
      items: [
        {
          name: "Events & Desk Schedule",
          href: "/host",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          ),
        },
        {
          name: "Floor Map & Stalls",
          href: "/host#floor",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
          ),
        },
        {
          name: "Publish New Event",
          href: "/host/new",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
        },
      ],
    },
    {
      group: "Digital Presence & Marketing",
      items: [
        {
          name: "Event Website Studio",
          href: "/studio?type=host",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          ),
        },
        {
          name: "Creative Design Studio",
          href: "/marketing",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          ),
        },
      ],
    },
    {
      group: "Venue Governance",
      items: [
        {
          name: "Host Profile & Venue KYC",
          href: "/host/profile",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          ),
        },
        {
          name: "Ticket Sales & Revenue",
          href: "/reports",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
        },
      ],
    },
  ];

  // 3. STALL OWNER / MERCHANT NAVIGATION (For individual sellers running a stall business)
  const sellerNavigationGroups = [
    {
      group: "Commerce & Sales",
      items: [
        {
          name: "Stall Hub & P&L",
          href: "/sell",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          ),
        },
        {
          name: "Products & Categories",
          href: "/products",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          ),
        },
        {
          name: "Central Inventory",
          href: "/inventory",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          ),
        },
        {
          name: "Retail POS Register",
          href: "/pos",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          ),
        },
      ],
    },
    {
      group: "Digital Presence & Marketing",
      items: [
        {
          name: "Website Studio",
          href: "/studio",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          ),
        },
        {
          name: "Creative Design Studio",
          href: "/marketing",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          ),
        },
        {
          name: "Digital Catalogue",
          href: shop ? `/catalogue/${shop.slug}` : "/sell",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          ),
        },
      ],
    },
    {
      group: "Growth & CRM",
      items: [
        {
          name: "Enquiries & Leads",
          href: "/crm/leads",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          ),
        },
        {
          name: "Customer Base",
          href: "/crm/customers",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ),
        },
      ],
    },
    {
      group: "Operations & Governance",
      items: [
        {
          name: "Finance & Invoicing",
          href: "/finance",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z" />
            </svg>
          ),
        },
        {
          name: "Team & Staff RBAC",
          href: "/team",
          icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          ),
        },
      ],
    },
  ];

  // Select active navigation based on exact user role
  const activeNavigationGroups = isAdmin
    ? adminNavigationGroups
    : isHost
      ? hostNavigationGroups
      : sellerNavigationGroups;

  return (
    <div className="min-h-screen bg-[#FCF7EF] flex flex-col md:flex-row text-[#0F172A]">
      {/* Mobile Top Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-[#ECE5D8]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 rounded-lg border border-[#ECE5D8] text-[#0F172A] hover:bg-[#FCF7EF]"
            aria-label="Toggle Navigation"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <Link href="/" className="flex items-center">
            <BrandLogo variant="lockup" size="sm" />
          </Link>
        </div>
        <Link
          href="/"
          className="text-xs font-bold px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 text-[#9A3412] border border-[#FDBA74]/60 shadow-2xs"
        >
          Marketplace
        </Link>
      </header>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[65] bg-black/40 backdrop-blur-xs md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 z-[70] md:z-40 h-screen transition-all duration-200 ease-in-out bg-white border-r border-[#ECE5D8] flex flex-col shadow-xl md:shadow-none ${collapsed ? "w-20" : "w-64"
          } ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        {/* Brand & Collapse */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#ECE5D8]">
          {!collapsed ? (
            <Link href="/" className="flex items-center gap-2.5">
              <DoorwayGMark className="w-8 h-8" />
              <div className="flex flex-col">
                <span className="leading-none text-[#0F172A] font-black text-lg tracking-tight">
                  gate<span className="text-[#F59E0B]">.</span>
                </span>
                <span className="text-[10px] text-[#64748B] font-bold tracking-wider mt-0.5 uppercase">
                  {isAdmin ? "Super Admin HQ" : isHost ? "Host Organizer" : "Staller Hub"}
                </span>
              </div>
            </Link>
          ) : (
            <Link href="/" className="mx-auto">
              <DoorwayGMark className="w-8 h-8" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden md:flex p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#FCF7EF] transition cursor-pointer"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg className={`w-4 h-4 transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>

        {/* Dynamic Context Header (Admin vs Host vs Stall Owner) */}
        {!collapsed && (
          <div className="p-3 border-b border-[#ECE5D8] bg-[#FCF7EF]/70">
            {isAdmin ? (
              <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl border border-[#FDBA74]/70 bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 shadow-2xs">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#E23744] via-[#EA580C] to-[#D97706] text-white flex items-center justify-center font-black text-xs uppercase shadow-xs shrink-0">
                  HQ
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#0F172A] truncate">Platform Super Admin</p>
                  <p className="text-[10px] text-[#9A3412] font-bold truncate">Governance · Live System</p>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="System Healthy" />
              </div>
            ) : isHost ? (
              <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/50 shadow-2xs">
                <div className="w-8 h-8 rounded-lg bg-[#0F172A] text-white flex items-center justify-center font-bold text-xs uppercase shadow-xs">
                  EV
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#0F172A] truncate">{state.account?.name ?? "Event Host Organizer"}</p>
                  <p className="text-[10px] text-emerald-700 font-medium truncate">Events &amp; Venues Desk</p>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#059669] shrink-0" title="Active Host" />
              </div>
            ) : (
              <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl border border-[#ECE5D8] bg-white shadow-2xs">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FFF1F2] to-[#FEF3C7] text-[#9A3412] border border-[#FDBA74]/50 flex items-center justify-center font-bold text-xs uppercase">
                  {shop?.name ? shop.name.slice(0, 2) : "ST"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] truncate">{shop?.name ?? "My Digital Stall"}</p>
                  <p className="text-[11px] text-[#64748B] truncate">{shop?.category ?? "Business"}</p>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#059669] shrink-0" title="Active Business" />
              </div>
            )}
          </div>
        )}

        {/* Nav Links (Strictly highlights single active item including ?tab=) */}
        <Suspense fallback={<div className="flex-1 px-3 py-4" />}>
          <SidebarNavigation
            groups={activeNavigationGroups}
            pathname={pathname}
            collapsed={collapsed}
            onCloseMobile={() => setMobileOpen(false)}
          />
        </Suspense>

        {/* Footer shortcuts */}
        <div className="p-3 border-t border-[#ECE5D8] flex flex-col gap-1">
          {state.activeOrganization && (
            <Link
              href={`/workspace/${state.activeOrganization.slug}`}
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#9A3412] bg-[#FCF7EF] border border-[#ECE5D8] hover:border-[#FDBA74] transition"
            >
              <svg className="w-4 h-4 text-[#E23744] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
              {!collapsed && <span className="truncate">{state.activeOrganization.name} Hub</span>}
            </Link>
          )}
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-[#0F172A] hover:bg-[#FCF7EF] transition"
          >
            <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            {!collapsed && <span>Central Marketplace</span>}
          </Link>
          {isAdmin ? (
            <Link
              href="/sell"
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-[#0F172A] hover:bg-[#FCF7EF] transition"
            >
              <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              {!collapsed && <span>Preview Staller View</span>}
            </Link>
          ) : (
            <Link
              href="/admin"
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-[#0F172A] hover:bg-[#FCF7EF] transition"
            >
              <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              {!collapsed && <span>Platform Admin</span>}
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        {(title || actions) && (
          <div className="bg-white/95 backdrop-blur-md border-b border-[#ECE5D8] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div>
              {title && <h1 className="text-xl font-extrabold text-[#0F172A] tracking-tight">{title}</h1>}
              {subtitle && <p className="text-xs text-[#57534E] mt-0.5">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-3">{actions}</div>}
          </div>
        )}
        <div className="flex-1 p-4 md:p-6">{children}</div>
      </main>
    </div>
  );
}

function SidebarNavigation({
  groups,
  pathname,
  collapsed,
  onCloseMobile,
}: {
  groups: { group: string; items: { name: string; href: string; icon: React.ReactNode }[] }[];
  pathname: string;
  collapsed: boolean;
  onCloseMobile: () => void;
}) {
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || (pathname === "/admin" ? "overview" : "");

  return (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {groups.map((grp) => (
        <div key={grp.group} className="space-y-1">
          {!collapsed && (
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              {grp.group}
            </p>
          )}
          {grp.items.map((item) => {
            const [itemPath, itemQuery] = item.href.split("?");
            const itemTab = itemQuery ? new URLSearchParams(itemQuery).get("tab") : "";
            const isActive = itemTab
              ? pathname === itemPath && currentTab === itemTab
              : pathname === item.href || (itemPath !== "/" && pathname.startsWith(itemPath + "/"));

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onCloseMobile}
                title={collapsed ? item.name : undefined}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] text-[#9A3412] border border-[#FDBA74]/70 font-bold shadow-2xs"
                    : "text-slate-600 hover:text-[#0F172A] hover:bg-[#FCF7EF] font-medium border border-transparent"
                }`}
              >
                <span className={isActive ? "text-[#E23744]" : "text-slate-400 group-hover:text-[#EA580C] transition-colors"}>
                  {item.icon}
                </span>
                {!collapsed && <span className="truncate">{item.name}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </div>
  );
}
