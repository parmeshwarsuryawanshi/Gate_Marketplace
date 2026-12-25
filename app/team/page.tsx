"use client";

import React, { useState } from "react";
import { useMarket } from "@/components/market-provider";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { btnPrimary, btnSecondary, btnDanger, field, Note, Badge } from "@/components/ui";
import type { StaffRole } from "@/lib/types";

export default function TeamPage() {
  const { state, addStaff, removeStaff, updateStaff } = useMarket();
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<StaffRole>("cashier");
  const [permissions, setPermissions] = useState({
    canManageProducts: true,
    canViewFinances: false,
    canOperatePOS: true,
    canEditDesign: false,
    canManageOrders: true,
  });

  const staffList = state.staff ?? [];

  const handleRoleChange = (selectedRole: StaffRole) => {
    setRole(selectedRole);
    if (selectedRole === "manager") {
      setPermissions({
        canManageProducts: true,
        canViewFinances: true,
        canOperatePOS: true,
        canEditDesign: true,
        canManageOrders: true,
      });
    } else if (selectedRole === "cashier") {
      setPermissions({
        canManageProducts: false,
        canViewFinances: false,
        canOperatePOS: true,
        canEditDesign: false,
        canManageOrders: true,
      });
    } else if (selectedRole === "inventory_clerk") {
      setPermissions({
        canManageProducts: true,
        canViewFinances: false,
        canOperatePOS: false,
        canEditDesign: false,
        canManageOrders: true,
      });
    } else if (selectedRole === "designer") {
      setPermissions({
        canManageProducts: false,
        canViewFinances: false,
        canOperatePOS: false,
        canEditDesign: true,
        canManageOrders: false,
      });
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await addStaff({
      name,
      email,
      phone,
      role,
      permissions,
    });
    setFeedback(res.message);
    if (res.ok) {
      setName("");
      setEmail("");
      setPhone("");
      setModalOpen(false);
    }
  };

  const handleRemove = async (staffId: string) => {
    if (!confirm("Are you sure you want to revoke this staff member's access?")) return;
    const res = await removeStaff(staffId);
    setFeedback(res.message);
  };

  const handleToggleStatus = async (staffId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "active" ? "suspended" : "active";
    const res = await updateStaff({ staffId, status: nextStatus });
    setFeedback(res.message);
  };

  return (
    <DashboardLayout
      title="Team & Staff Management"
      subtitle="Delegate stall operations, cash counter, website editing, and inventory to your team with role-based permissions."
      actions={
        <button onClick={() => setModalOpen(true)} className={btnPrimary}>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Invite Team Member
        </button>
      }
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <Note>{feedback}</Note>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Total Staff</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{staffList.length}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Active Operators</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {staffList.filter((s) => s.status === "active").length}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Cashiers & POS</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">
              {staffList.filter((s) => s.permissions?.canOperatePOS).length}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Design & Catalog Editors</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {staffList.filter((s) => s.permissions?.canEditDesign || s.permissions?.canManageProducts).length}
            </p>
          </div>
        </div>

        {/* Staff Table */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-900">Assigned Team Members</h2>
            <span className="text-xs text-zinc-500">{staffList.length} members configured</span>
          </div>

          {staffList.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-red-50 text-[#E23744] flex items-center justify-center mb-3">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-sm font-semibold text-zinc-900">No staff added yet</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                Invite cashiers, managers, or catalog editors so they can help run your stall, POS register, and digital presence without sharing passwords.
              </p>
              <button onClick={() => setModalOpen(true)} className={`${btnPrimary} mt-4`}>
                Invite First Member
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50/70 border-b border-zinc-100 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Member</th>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5">Permissions Granted</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {staffList.map((member) => (
                    <tr key={member.id} className="hover:bg-zinc-50/50 transition">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-zinc-900">{member.name}</div>
                        <div className="text-xs text-zinc-500">{member.email} · {member.phone || "No phone"}</div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="primary">
                          {member.role.replace("_", " ").toUpperCase()}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5 max-w-xs">
                          {member.permissions?.canOperatePOS && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">POS</span>
                          )}
                          {member.permissions?.canManageProducts && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">Products</span>
                          )}
                          {member.permissions?.canManageOrders && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">Orders</span>
                          )}
                          {member.permissions?.canEditDesign && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">Design</span>
                          )}
                          {member.permissions?.canViewFinances && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">Finances</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={member.status === "active" ? "success" : "warning"}>
                          {member.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handleToggleStatus(member.id, member.status)}
                            className="text-xs font-semibold text-zinc-600 hover:text-zinc-900 px-2 py-1 rounded hover:bg-zinc-100"
                          >
                            {member.status === "active" ? "Suspend" : "Activate"}
                          </button>
                          <button
                            onClick={() => handleRemove(member.id)}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-2 py-1 rounded hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* RBAC Permission Matrix Reference */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6">
          <h3 className="text-sm font-bold text-zinc-900 mb-2">Role Capabilities & Permission Matrix</h3>
          <p className="text-xs text-zinc-500 mb-4">
            Security policy enforced across Gate V4.0 endpoints and screens.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="border border-zinc-200 rounded-xl p-3 bg-zinc-50/50">
              <span className="font-bold text-zinc-900 block mb-1">Manager</span>
              <p className="text-zinc-600 mb-2">Full operational delegated owner. Manages catalogue, staff, POS, and financial ledgers.</p>
              <span className="text-[10px] text-emerald-700 font-semibold">ALL PERMISSIONS</span>
            </div>
            <div className="border border-zinc-200 rounded-xl p-3 bg-zinc-50/50">
              <span className="font-bold text-zinc-900 block mb-1">Cashier</span>
              <p className="text-zinc-600 mb-2">Front-desk retail operator. Operates POS checkout, processes walk-in orders & receipts.</p>
              <span className="text-[10px] text-[#E23744] font-semibold">POS + ORDERS ONLY</span>
            </div>
            <div className="border border-zinc-200 rounded-xl p-3 bg-zinc-50/50">
              <span className="font-bold text-zinc-900 block mb-1">Inventory Clerk</span>
              <p className="text-zinc-600 mb-2">Stock & warehouse operator. Records received goods, stock adjustments & barcodes.</p>
              <span className="text-[10px] text-blue-700 font-semibold">INVENTORY + CATALOGUE</span>
            </div>
            <div className="border border-zinc-200 rounded-xl p-3 bg-zinc-50/50">
              <span className="font-bold text-zinc-900 block mb-1">Designer</span>
              <p className="text-zinc-600 mb-2">Marketing creator. Designs flyers, banners in Canva Studio and manages social assets.</p>
              <span className="text-[10px] text-amber-700 font-semibold">DESIGN & CREATIVE</span>
            </div>
          </div>
        </div>
      </div>

      {/* Invite Staff Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h3 className="text-base font-bold text-zinc-900">Invite Team Member</h3>
              <button onClick={() => setModalOpen(false)} className="text-zinc-400 hover:text-zinc-700">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleInvite} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={field}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="rahul@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={field}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={field}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Select Preset Role</label>
                <select
                  value={role}
                  onChange={(e) => handleRoleChange(e.target.value as StaffRole)}
                  className={field}
                >
                  <option value="cashier">Cashier (POS & Counter Orders)</option>
                  <option value="manager">Manager (Full Stall & Operations Admin)</option>
                  <option value="inventory_clerk">Inventory Clerk (Stock & Products)</option>
                  <option value="designer">Designer (Creative Canva & Social Hub)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-2">Granular Permissions</label>
                <div className="space-y-2 border border-zinc-200 rounded-xl p-3 bg-zinc-50/50">
                  <label className="flex items-center gap-2.5 text-xs text-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permissions.canOperatePOS}
                      onChange={(e) => setPermissions({ ...permissions, canOperatePOS: e.target.checked })}
                      className="rounded text-[#E23744] focus:ring-[#E23744]"
                    />
                    <span>Operate Retail POS Register & Issue Receipts</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permissions.canManageOrders}
                      onChange={(e) => setPermissions({ ...permissions, canManageOrders: e.target.checked })}
                      className="rounded text-[#E23744] focus:ring-[#E23744]"
                    />
                    <span>View & Fulfill Customer Orders</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permissions.canManageProducts}
                      onChange={(e) => setPermissions({ ...permissions, canManageProducts: e.target.checked })}
                      className="rounded text-[#E23744] focus:ring-[#E23744]"
                    />
                    <span>Manage Products, Stock Levels & Categories</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permissions.canEditDesign}
                      onChange={(e) => setPermissions({ ...permissions, canEditDesign: e.target.checked })}
                      className="rounded text-[#E23744] focus:ring-[#E23744]"
                    />
                    <span>Edit Website & Creative Studio Banners</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permissions.canViewFinances}
                      onChange={(e) => setPermissions({ ...permissions, canViewFinances: e.target.checked })}
                      className="rounded text-[#E23744] focus:ring-[#E23744]"
                    />
                    <span>View Financial Reports, P&L & Invoices</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
                <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={btnPrimary}>
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

