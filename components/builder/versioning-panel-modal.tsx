"use client";

import React, { useState } from "react";
import type {
  WebsiteCheckpoint,
  WebsiteConfig,
  WebsiteEnvironment,
} from "@/lib/builder/types";
import {
  hasEnvDiff,
  hasUncommittedChanges,
} from "@/lib/builder/versioning";

interface VersioningCheckpointsModalProps {
  open: boolean;
  onClose: () => void;
  config: WebsiteConfig;
  publicUrl?: string;
  isSaving: boolean;
  onSaveCheckpoint: (message: string, targetEnv: WebsiteEnvironment) => Promise<void>;
  onPromoteEnv: (fromEnv: WebsiteEnvironment, toEnv: WebsiteEnvironment) => Promise<void>;
  onCheckoutCheckpoint: (checkpointId: string) => void;
  onDeployCheckpointToEnv: (
    checkpointId: string,
    targetEnv: WebsiteEnvironment
  ) => Promise<void>;
}

function formatShortTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString("en-IN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function VersioningCheckpointsModal({
  open,
  onClose,
  config,
  publicUrl,
  isSaving,
  onSaveCheckpoint,
  onPromoteEnv,
  onCheckoutCheckpoint,
  onDeployCheckpointToEnv,
}: VersioningCheckpointsModalProps) {
  const [commitMessage, setCommitMessage] = useState("");
  const [filterEnv, setFilterEnv] = useState<"all" | WebsiteEnvironment>("all");

  if (!open) return null;

  const versioning = config.versioning;
  const envs = versioning?.environments;
  const checkpoints = versioning?.checkpoints || [];
  const checkedOutId = versioning?.checkedOutCheckpointId;
  const dirty = hasUncommittedChanges(config);
  const devAheadOfUat = hasEnvDiff(config, "dev", "uat");
  const uatAheadOfProd = hasEnvDiff(config, "uat", "prod");
  const devAheadOfProd = hasEnvDiff(config, "dev", "prod");

  const filteredCheckpoints =
    filterEnv === "all"
      ? checkpoints
      : checkpoints.filter((c) => c.environment === filterEnv);

  const envUrl = (env: WebsiteEnvironment) => {
    if (!publicUrl) return undefined;
    if (env === "prod") return publicUrl;
    return `${publicUrl}${publicUrl.includes("?") ? "&" : "?"}env=${env}`;
  };

  const handleCommit = async (targetEnv: WebsiteEnvironment) => {
    const msg =
      commitMessage.trim() ||
      (targetEnv === "prod"
        ? "Direct production release"
        : targetEnv === "uat"
          ? "Stage build for UAT review"
          : "Save DEV checkpoint");
    await onSaveCheckpoint(msg, targetEnv);
    setCommitMessage("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-950 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 border border-white/15">
              <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight">
                Release Pipeline, Environments &amp; Checkpoints
              </h2>
              <p className="text-[11px] text-zinc-400">
                Save checkpoints in DEV, stage in UAT, checkout history, and deploy only verified versions to PROD
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            Close ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-zinc-50/70">
          {/* 1. ENVIRONMENT PIPELINE CARDS: DEV -> UAT -> PROD */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* DEV CARD */}
            <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-700 uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                  DEV Environment
                </span>
                {dirty && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                    Uncommitted Edits
                  </span>
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {envs?.dev?.shortHash || "draft"}
                  </span>
                  <span className="text-xs font-bold text-zinc-900 truncate">
                    {envs?.dev?.message || "Working draft"}
                  </span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-1">
                  Updated: {envs?.dev?.updatedAt ? formatShortTime(envs.dev.updatedAt) : "Not committed yet"}
                </p>
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                {publicUrl && (
                  <a
                    href={envUrl("dev")}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 text-center rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 text-[11px] font-bold text-zinc-700 hover:bg-zinc-100"
                  >
                    Preview DEV ↗
                  </a>
                )}
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => onPromoteEnv("dev", "uat")}
                  className="flex-1 rounded-lg bg-sky-600 py-1.5 text-[11px] font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  Promote → UAT
                </button>
              </div>
            </div>

            {/* UAT CARD */}
            <div className="rounded-2xl border border-violet-200 bg-white p-4 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-[10px] font-extrabold text-violet-700 uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
                  UAT Staging
                </span>
                {devAheadOfUat ? (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                    Behind DEV
                  </span>
                ) : (
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                    Synced w/ DEV
                  </span>
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {envs?.uat?.shortHash || "none"}
                  </span>
                  <span className="text-xs font-bold text-zinc-900 truncate">
                    {envs?.uat?.message || "Awaiting promotion"}
                  </span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-1">
                  Updated: {envs?.uat?.updatedAt ? formatShortTime(envs.uat.updatedAt) : "Baseline"}
                </p>
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                {publicUrl && (
                  <a
                    href={envUrl("uat")}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 text-center rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 text-[11px] font-bold text-zinc-700 hover:bg-zinc-100"
                  >
                    Preview UAT ↗
                  </a>
                )}
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => onPromoteEnv("uat", "prod")}
                  className="flex-1 rounded-lg bg-[#E23744] py-1.5 text-[11px] font-bold text-white hover:bg-[#CB202D] disabled:opacity-50"
                >
                  Deploy → PROD
                </button>
              </div>
            </div>

            {/* PROD CARD */}
            <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  PROD (Original Live)
                </span>
                {uatAheadOfProd || devAheadOfProd ? (
                  <span className="rounded bg-red-50 border border-red-200 px-1.5 py-0.5 text-[9px] font-bold text-red-700">
                    Pending Deploy
                  </span>
                ) : (
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                    Up to Date
                  </span>
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {envs?.prod?.shortHash || "live"}
                  </span>
                  <span className="text-xs font-bold text-zinc-900 truncate">
                    {envs?.prod?.message || "Live storefront"}
                  </span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-1">
                  Deployed: {envs?.prod?.updatedAt ? formatShortTime(envs.prod.updatedAt) : "Baseline"}
                </p>
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                {publicUrl && (
                  <a
                    href={envUrl("prod")}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 text-center rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 text-[11px] font-bold text-zinc-700 hover:bg-zinc-100"
                  >
                    Open Live Site ↗
                  </a>
                )}
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleCommit("prod")}
                  className="flex-1 rounded-lg bg-[#E23744] py-1.5 text-[11px] font-bold text-white hover:bg-[#c82333] disabled:opacity-50"
                >
                  Publish Working → PROD
                </button>
              </div>
            </div>
          </div>

          {/* 2. CREATE NEW CHECKPOINT (GIT COMMIT) */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-800">
                  Commit Working Changes as a Checkpoint
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Saving to DEV or UAT creates a safe checkpoint without modifying the live public website (PROD).
                </p>
              </div>
              {dirty ? (
                <span className="rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                  ● Modified Working Tree
                </span>
              ) : (
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold text-zinc-600">
                  Clean vs DEV
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                placeholder="Describe this checkpoint (e.g. Adjusted mobile badge padding & hero CTA)"
                className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-900 outline-none focus:border-zinc-900 focus:bg-white"
              />
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleCommit("dev")}
                className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Commit to DEV"}
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleCommit("uat")}
                className="rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-bold text-violet-700 hover:bg-violet-100 disabled:opacity-50"
              >
                Commit → UAT
              </button>
            </div>
          </div>

          {/* 3. CHECKPOINT VERSION HISTORY & CHECKOUTS */}
          <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-3">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-800">
                  Checkpoint History &amp; Git Checkout ({checkpoints.length})
                </h3>
                <p className="text-[10px] text-zinc-500">
                  Checkout any past version into Studio or deploy/rollback any checkpoint to DEV, UAT, or PROD
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 text-[10px] font-bold">
                {(["all", "dev", "uat", "prod"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilterEnv(f)}
                    className={`rounded-lg px-2.5 py-1 uppercase transition ${
                      filterEnv === f
                        ? "bg-zinc-900 text-white"
                        : "text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-zinc-100 max-h-[300px] overflow-y-auto">
              {filteredCheckpoints.map((cp: WebsiteCheckpoint) => {
                const isCheckedOut = checkedOutId === cp.id;
                const isDev = envs?.dev?.checkpointId === cp.id;
                const isUat = envs?.uat?.checkpointId === cp.id;
                const isProd = envs?.prod?.checkpointId === cp.id;

                return (
                  <div
                    key={cp.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 ${
                      isCheckedOut ? "bg-sky-50/50" : "hover:bg-zinc-50"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                          #{cp.number} · {cp.shortHash}
                        </span>
                        {isDev && (
                          <span className="rounded bg-sky-100 border border-sky-200 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-800 uppercase">
                            HEAD: DEV
                          </span>
                        )}
                        {isUat && (
                          <span className="rounded bg-violet-100 border border-violet-200 px-1.5 py-0.5 text-[9px] font-extrabold text-violet-800 uppercase">
                            UAT
                          </span>
                        )}
                        {isProd && (
                          <span className="rounded bg-emerald-100 border border-emerald-200 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800 uppercase">
                            LIVE: PROD
                          </span>
                        )}
                        {isCheckedOut && (
                          <span className="rounded bg-amber-100 border border-amber-200 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                            Checked Out in Editor
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-zinc-900 truncate">
                        {cp.message}
                      </p>
                      <p className="text-[10px] text-zinc-400">
                        {formatShortTime(cp.createdAt)} · {cp.author || "Merchant"} ·{" "}
                        {cp.snapshot.pages.length} pages
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onCheckoutCheckpoint(cp.id);
                        }}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[10px] font-bold text-zinc-800 hover:bg-zinc-100"
                      >
                        Checkout
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => onDeployCheckpointToEnv(cp.id, "uat")}
                        className="rounded-lg border border-violet-200 bg-violet-50 px-2 py-1 text-[10px] font-bold text-violet-700 hover:bg-violet-100 disabled:opacity-50"
                      >
                        Set UAT
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => onDeployCheckpointToEnv(cp.id, "prod")}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        Deploy PROD
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
