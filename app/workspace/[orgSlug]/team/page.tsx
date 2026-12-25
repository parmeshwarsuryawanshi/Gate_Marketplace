"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { useMarket } from "@/components/market-provider";
import { postJson, refreshBoot } from "@/components/market-store";
import type { OrgMemberRole } from "@/lib/types";

export default function WorkspaceTeamPage() {
  const params = useParams<{ orgSlug: string }>();
  const { state } = useMarket();
  const orgSlug = params.orgSlug;
  const org = state.myOrganizations?.find((o) => o.slug === orgSlug) ?? state.activeOrganization;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrgMemberRole>("cashier");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const members = state.orgMemberships ?? [];
  const invitations = state.orgInvitations ?? [];

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await postJson("/api/act", {
      type: "inviteOrgMember",
      organizationId: org?.id,
      name,
      email,
      role,
    });
    setBusy(false);
    setFeedback(res.message);
    if (res.ok) {
      setName("");
      setEmail("");
      await refreshBoot();
    }
  }

  async function handleRoleChange(membershipId: string, nextRole: OrgMemberRole) {
    const res = await postJson("/api/act", {
      type: "updateOrgMemberRole",
      membershipId,
      role: nextRole,
    });
    setFeedback(res.message);
    if (res.ok) await refreshBoot();
  }

  async function handleRemoveMember(membershipId: string) {
    const res = await postJson("/api/act", { type: "removeOrgMember", membershipId });
    setFeedback(res.message);
    if (res.ok) await refreshBoot();
  }

  async function handleRevokeInvite(invitationId: string) {
    const res = await postJson("/api/act", { type: "revokeOrgInvitation", invitationId });
    setFeedback(res.message);
    if (res.ok) await refreshBoot();
  }

  return (
    <WorkspaceShell
      orgSlug={orgSlug}
      section="team"
      title={`${org?.name || orgSlug} · Team & Role Access`}
      subtitle="Invite employees, cashiers, designers, or event coordinators with real RBAC permissions"
    >
      {feedback && (
        <div className="rounded-xl border border-[#ECE5D8] bg-white px-4 py-2.5 text-xs font-bold text-[#0F172A]">
          {feedback}
        </div>
      )}

      <form onSubmit={handleInvite} className="rounded-2xl border border-[#ECE5D8] bg-white p-5 space-y-4">
        <h3 className="text-sm font-extrabold text-[#0F172A]">Invite Team Member</h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Employee Name"
            className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-semibold"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@business.com"
            className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-semibold"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as OrgMemberRole)}
            className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-bold"
          >
            <option value="manager">Manager (Full Ops)</option>
            <option value="cashier">Cashier (POS + Orders)</option>
            <option value="designer">Designer (Studio + Web)</option>
            <option value="inventory_clerk">Inventory Clerk (Catalog)</option>
            <option value="event_coordinator">Event Coordinator</option>
            <option value="admin">Org Admin</option>
          </select>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#E23744] px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
          >
            {busy ? "Sending…" : "Send Invite"}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-[#ECE5D8] bg-white overflow-hidden">
        <div className="px-5 py-3 border-b border-[#ECE5D8] flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0F172A]">Active Members ({members.length})</h3>
        </div>
        <div className="divide-y divide-[#ECE5D8]">
          {members.map((m) => (
            <div key={m.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#0F172A]">
                  {m.userName}{" "}
                  <span className="ml-1.5 rounded-full bg-[#FCF7EF] border border-[#ECE5D8] px-2 py-0.5 text-[10px] font-bold">
                    {m.role}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500">{m.userEmail} · Status: {m.status}</p>
              </div>
              {m.role !== "owner" && (
                <div className="flex items-center gap-2">
                  <select
                    value={m.role}
                    onChange={(e) => void handleRoleChange(m.id, e.target.value as OrgMemberRole)}
                    className="rounded-lg border border-[#ECE5D8] bg-[#FCF7EF] px-2.5 py-1.5 text-xs font-bold"
                  >
                    <option value="manager">manager</option>
                    <option value="cashier">cashier</option>
                    <option value="designer">designer</option>
                    <option value="inventory_clerk">inventory_clerk</option>
                    <option value="event_coordinator">event_coordinator</option>
                    <option value="admin">admin</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleRemoveMember(m.id)}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-[#C81E2B] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {invitations.length > 0 && (
        <div className="rounded-2xl border border-[#ECE5D8] bg-white overflow-hidden">
          <div className="px-5 py-3 border-b border-[#ECE5D8]">
            <h3 className="text-sm font-extrabold text-[#0F172A]">Invitations ({invitations.length})</h3>
          </div>
          <div className="divide-y divide-[#ECE5D8]">
            {invitations.map((inv) => (
              <div key={inv.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#0F172A]">
                    {inv.name} ({inv.email})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Role: {inv.role} · Status: {inv.status}
                  </p>
                </div>
                {inv.status === "pending" && (
                  <button
                    type="button"
                    onClick={() => void handleRevokeInvite(inv.id)}
                    className="rounded-lg border border-[#ECE5D8] px-3 py-1.5 text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
