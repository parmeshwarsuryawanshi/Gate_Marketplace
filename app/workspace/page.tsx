"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { useMarket } from "@/components/market-provider";
import { postJson, refreshBoot } from "@/components/market-store";
import type { OrgType } from "@/lib/types";

export default function WorkspaceIndexPage() {
  const { state, booted } = useMarket();
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [orgType, setOrgType] = useState<OrgType>("business");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeOrg = state.activeOrganization ?? state.myOrganizations?.[0] ?? null;

  useEffect(() => {
    if (booted && activeOrg?.slug) {
      router.replace(`/workspace/${activeOrg.slug}`);
    }
  }, [booted, activeOrg, router]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await postJson("/api/act", {
      type: "createOrganization",
      name,
      slug: slug || name,
      orgType,
    });
    setBusy(false);
    if (!res.ok) {
      setMsg(res.message);
      return;
    }
    await refreshBoot();
    if (typeof res.orgSlug === "string") {
      router.push(`/workspace/${res.orgSlug}`);
    }
  }

  return (
    <DashboardLayout title="Organization Workspace" subtitle="Launch your business or event organizer portal">
      {!booted ? (
        <div className="p-10 text-center text-xs text-slate-500">Checking your organizations…</div>
      ) : !state.account ? (
        <div className="max-w-lg rounded-2xl border border-[#ECE5D8] bg-white p-8 text-center">
          <h2 className="text-lg font-extrabold text-[#0F172A]">Sign in to access Workspaces</h2>
          <Link href="/login" className="mt-4 inline-flex rounded-xl bg-[#E23744] px-5 py-2.5 text-xs font-bold text-white">
            Sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleCreate} className="max-w-lg rounded-2xl border border-[#ECE5D8] bg-white p-6 space-y-4 shadow-2xs">
          <h2 className="text-base font-extrabold text-[#0F172A]">Create your first Gate Organization</h2>
          <p className="text-xs text-slate-600">
            Get a shareable website route like <code className="font-mono font-bold">gate.com/chocoelite/website</code> without managing external domains.
          </p>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Business or Organizer Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. ChocoElite"
              className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Website Route Slug</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="chocoelite"
              className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Workspace Type</label>
            <select
              value={orgType}
              onChange={(e) => setOrgType(e.target.value as OrgType)}
              className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-semibold"
            >
              <option value="business">Business / Stall Owner</option>
              <option value="organizer">Event Organizer</option>
              <option value="hybrid">Both (Business + Event Organizer)</option>
            </select>
          </div>
          {msg && <p className="text-xs font-semibold text-[#E23744]">{msg}</p>}
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#E23744] px-5 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
          >
            {busy ? "Creating…" : "Create Workspace"}
          </button>
        </form>
      )}
    </DashboardLayout>
  );
}
