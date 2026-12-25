"use client";

import React, { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { useMarket } from "@/components/market-provider";

export default function WorkspaceHistoryPage() {
  const params = useParams<{ orgSlug: string }>();
  const { state } = useMarket();
  const orgSlug = params.orgSlug;
  const org = state.myOrganizations?.find((o) => o.slug === orgSlug) ?? state.activeOrganization;
  const [query, setQuery] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");

  const entries = useMemo(() => {
    const list = state.activityHistory ?? [];
    return list.filter((item) => {
      if (entityFilter !== "all" && item.entityType !== entityFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        item.action.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.actorName.toLowerCase().includes(q)
      );
    });
  }, [state.activityHistory, query, entityFilter]);

  const entityTypes = Array.from(new Set((state.activityHistory ?? []).map((i) => i.entityType)));

  return (
    <WorkspaceShell
      orgSlug={orgSlug}
      section="history"
      title={`${org?.name || orgSlug} · Immutable Activity History`}
      subtitle="Unbounded append-only log of team, catalog, website, media, and payout events"
    >
      <div className="rounded-2xl border border-[#ECE5D8] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search action, actor, or summary…"
          className="w-full sm:w-72 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-semibold"
        />
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-bold"
        >
          <option value="all">All Entities ({(state.activityHistory ?? []).length})</option>
          {entityTypes.map((et) => (
            <option key={et} value={et}>
              {et}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-[#ECE5D8] bg-white overflow-hidden">
        {entries.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No activity history entries match your filter yet.
          </div>
        ) : (
          <div className="divide-y divide-[#ECE5D8]">
            {entries.map((entry) => (
              <div key={entry.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#FCF7EF] border border-[#ECE5D8] px-2 py-0.5 text-[10px] font-bold text-[#0F172A]">
                      {entry.entityType}
                    </span>
                    <span className="text-xs font-extrabold text-[#0F172A]">{entry.action}</span>
                    <span className="text-[11px] text-slate-500">by {entry.actorName}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{entry.summary}</p>
                </div>
                <span className="text-[11px] font-mono text-slate-500 shrink-0">
                  {new Date(entry.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
