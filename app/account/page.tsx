"use client";

import { useMarket } from "@/components/market-provider";
import { postJson, refreshBoot } from "@/components/market-store";
import { ArrowRightIcon, Note, btnAccent, btnForwardLink, btnForwardPill, field } from "@/components/ui";
import { CATEGORIES, type AccountSettings, type Category } from "@/lib/types";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function AccountPage() {
  const { state, booted, setCustomer } = useMarket();
  const account = state.account;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("Pune");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState<Category>("Handmade");
  const [settings, setSettings] = useState<AccountSettings>({ orderAlerts: true, offers: false, sms: true });
  const [note, setNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [inviteNote, setInviteNote] = useState<string | null>(null);
  const seen = useRef("");

  useEffect(() => {
    if (!account || seen.current === account.id) return;
    seen.current = account.id;
    setName(account.name);
    setPhone(account.phone);
    setArea(account.area);
    setCity(account.city);
    setAddress(account.address);
    setBio(account.bio);
    setBusinessName(account.businessName);
    setCategory(account.category);
    setSettings(account.settings);
  }, [account]);

  if (!booted) {
    return (
      <div className="min-h-[60vh] bg-[#FCF7EF] px-5 py-16 text-center text-xs font-semibold text-slate-500">
        Loading your account…
      </div>
    );
  }

  if (!account) {
    return (
      <div className="min-h-[70vh] bg-[#FCF7EF] flex items-center justify-center px-5 py-16">
        <div className="max-w-md w-full rounded-2xl border border-[#ECE5D8] bg-white p-8 text-center shadow-2xs space-y-4">
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Sign in to open your profile</h1>
          <p className="text-xs text-slate-600">
            Manage your delivery address, notification settings, orders, receipts, and organizations.
          </p>
          <Link href="/login?next=/account" className={btnForwardPill}>
            <span>Sign in to Gate</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </div>
    );
  }

  const roleLabel =
    account.role === "seller"
      ? "Stall Owner"
      : account.role === "host"
        ? "Event Organizer"
        : account.role === "admin"
          ? "Platform Admin"
          : "Shopper";

  const myOrgs = state.myOrganizations ?? [];
  const pendingInvites = (state.orgInvitations ?? []).filter(
    (inv) => inv.status === "pending" && inv.email.toLowerCase() === account.email.toLowerCase()
  );

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const result = await setCustomer({ name, phone, area, city, address, bio, businessName, category, settings } as never);
    setSaving(false);
    setNote(result.message);
  }

  async function acceptInvite(invitationId: string) {
    const res = await postJson("/api/act", { type: "acceptOrgInvitation", invitationId });
    setInviteNote(res.message);
    if (res.ok) await refreshBoot();
  }

  const initials = account.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="min-h-screen bg-[#FCF7EF] px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        {/* Identity Header Card */}
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 rounded-2xl bg-gradient-to-br from-[#C81E2B] to-[#F43F5E] text-white font-extrabold text-xl flex items-center justify-center shadow-sm">
              {initials || "G"}
            </div>
            <div>
              <span className="inline-flex items-center rounded-full bg-[#FCF7EF] border border-[#ECE5D8] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#E23744]">
                {roleLabel}
              </span>
              <h1 className="mt-1 text-2xl font-extrabold text-[#0F172A] tracking-tight">{account.name}</h1>
              <p className="text-xs text-slate-600">
                {account.email} · {account.area || "Hadapsar"}, {account.city || "Pune"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/orders" className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:border-[#E23744]/40 transition">
              Orders ({state.orders.length})
            </Link>
            <Link href="/receipts" className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:border-[#E23744]/40 transition">
              Receipts &amp; Spend
            </Link>
            <Link href="/support" className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:border-[#E23744]/40 transition">
              Support
            </Link>
            {state.activeOrganization && (
              <Link href={`/workspace/${state.activeOrganization.slug}`} className={btnForwardPill}>
                <span>Workspace Hub</span>
                <ArrowRightIcon />
              </Link>
            )}
            {account.role === "admin" && (
              <Link href="/admin" className={btnForwardPill}>
                <span>Admin Desk</span>
                <ArrowRightIcon />
              </Link>
            )}
          </div>
        </div>

        {/* Pending Organization Invitations */}
        {pendingInvites.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-amber-950">Pending Team Invitations</h2>
            {inviteNote && <p className="text-xs font-bold text-emerald-700">{inviteNote}</p>}
            <div className="space-y-2">
              {pendingInvites.map((inv) => (
                <div key={inv.id} className="rounded-xl border border-amber-200 bg-white p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold text-[#0F172A]">{inv.organizationName}</p>
                    <p className="text-[11px] text-slate-600">Role: {inv.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void acceptInvite(inv.id)}
                    className="rounded-xl bg-[#E23744] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Accept Invite
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* My Organizations Strip */}
        {myOrgs.length > 0 && (
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0F172A]">Your Gate Organizations ({myOrgs.length})</h2>
              <Link href="/workspace" className={btnForwardLink}>
                <span>Open Workspaces</span>
                <ArrowRightIcon />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {myOrgs.map((org) => (
                <div key={org.id} className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#0F172A] truncate">{org.name}</p>
                    <p className="text-[11px] font-mono text-slate-500 truncate">/{org.slug}/website</p>
                  </div>
                  <Link href={`/workspace/${org.slug}`} className={btnForwardLink}>
                    <span>Manage</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Profile Form + Notification Settings */}
        <form onSubmit={(event) => void save(event)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-extrabold text-[#0F172A]">Personal &amp; Delivery Information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-700">
                Full Name
                <input className={`${field} mt-1.5`} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="text-xs font-bold text-slate-700">
                Mobile Phone
                <input className={`${field} mt-1.5`} value={phone} onChange={(e) => setPhone(e.target.value)} />
              </label>
              <label className="text-xs font-bold text-slate-700">
                Area / Locality
                <input className={`${field} mt-1.5`} value={area} onChange={(e) => setArea(e.target.value)} />
              </label>
              <label className="text-xs font-bold text-slate-700">
                City
                <input className={`${field} mt-1.5`} value={city} onChange={(e) => setCity(e.target.value)} />
              </label>
            </div>
            <label className="block text-xs font-bold text-slate-700">
              Default Delivery Address
              <textarea className={`${field} mt-1.5 min-h-20`} value={address} onChange={(e) => setAddress(e.target.value)} />
            </label>

            {account.role === "seller" && (
              <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-[#ECE5D8]">
                <label className="text-xs font-bold text-slate-700">
                  Stall / Business Name
                  <input className={`${field} mt-1.5`} value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
                </label>
                <label className="text-xs font-bold text-slate-700">
                  Primary Category
                  <select className={`${field} mt-1.5`} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                    {CATEGORIES.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {account.role === "host" && (
              <label className="block text-xs font-bold text-slate-700 pt-2 border-t border-[#ECE5D8]">
                Organizer Bio
                <textarea className={`${field} mt-1.5 min-h-20`} value={bio} onChange={(e) => setBio(e.target.value)} />
              </label>
            )}
          </div>

          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xs flex flex-col justify-between space-y-5">
            <div id="settings" className="space-y-4 scroll-mt-24">
              <h2 className="text-base font-extrabold text-[#0F172A]">Notification Preferences</h2>
              <div className="space-y-3">
                <Check
                  label="Order updates & dispatch alerts"
                  checked={settings.orderAlerts}
                  onChange={(orderAlerts) => setSettings({ ...settings, orderAlerts })}
                />
                <Check
                  label="Offers from nearby stalls"
                  checked={settings.offers}
                  onChange={(offers) => setSettings({ ...settings, offers })}
                />
                <Check
                  label="SMS order status updates"
                  checked={settings.sms}
                  onChange={(sms) => setSettings({ ...settings, sms })}
                />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#ECE5D8]">
              <button type="submit" disabled={saving} className={`${btnAccent} w-full`}>
                {saving ? "Saving…" : "Save Profile"}
              </button>
              <Note>{note}</Note>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] cursor-pointer">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(input) => onChange(input.target.checked)}
        className="h-4 w-4 accent-[#E23744]"
      />
    </label>
  );
}
