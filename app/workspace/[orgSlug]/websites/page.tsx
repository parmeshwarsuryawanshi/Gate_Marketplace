"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { WorkspaceShell, formatBytes } from "@/components/workspace/workspace-shell";
import { ArrowRightIcon, btnForwardLink } from "@/components/ui";
import { ImageUploadPicker } from "@/components/builder/image-upload-picker";
import { useMarket } from "@/components/market-provider";
import { postJson, refreshBoot } from "@/components/market-store";

export default function WorkspaceWebsitesMediaPage() {
  const params = useParams<{ orgSlug: string }>();
  const { state } = useMarket();
  const orgSlug = params.orgSlug;
  const org = state.myOrganizations?.find((o) => o.slug === orgSlug) ?? state.activeOrganization;
  const [lastUploadedUrl, setLastUploadedUrl] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const assets = state.mediaAssets ?? [];
  const designs = state.designProjects ?? [];

  async function handleDeleteAsset(assetId: string) {
    const res = await postJson("/api/act", { type: "deleteMediaAsset", assetId });
    setNotice(res.message);
    if (res.ok) await refreshBoot();
  }

  return (
    <WorkspaceShell
      orgSlug={orgSlug}
      section="websites"
      title={`${org?.name || orgSlug} · Websites & Media Vault`}
      subtitle="Manage your Gate-hosted shareable URLs, uploaded media files, and Design Studio saves"
    >
      {notice && (
        <div className="rounded-xl border border-[#ECE5D8] bg-white px-4 py-2.5 text-xs font-bold text-[#0F172A]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#0F172A]">Shareable Routes Under Gate</h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] p-3">
              <div>
                <p className="font-bold text-[#0F172A]">Primary Business Website</p>
                <p className="font-mono text-slate-600">gate.com/{orgSlug}/website</p>
              </div>
              <Link href={`/${orgSlug}/website`} className={btnForwardLink}>
                <span>Visit</span>
                <ArrowRightIcon />
              </Link>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] p-3">
              <div>
                <p className="font-bold text-[#0F172A]">Dedicated Digital Store (Catalog &amp; Cart)</p>
                <p className="font-mono text-slate-600">gate.com/{orgSlug}/store</p>
              </div>
              <Link href={`/${orgSlug}/store`} className={btnForwardLink}>
                <span>Visit Store</span>
                <ArrowRightIcon />
              </Link>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] p-3">
              <div>
                <p className="font-bold text-[#0F172A]">Marketplace Storefront Alias</p>
                <p className="font-mono text-slate-600">gate.com/shops/{orgSlug}</p>
              </div>
              <Link href={`/shops/${orgSlug}`} className={btnForwardLink}>
                <span>Visit</span>
                <ArrowRightIcon />
              </Link>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FCF7EF] p-3">
              <div>
                <p className="font-bold text-[#0F172A]">Customize Website Sections</p>
                <p className="text-slate-600">Edit pages, publish to dev / uat / prod</p>
              </div>
              <Link href="/website-studio" className={btnForwardLink}>
                <span>Open Studio</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#0F172A]">Upload to Organization Media Vault</h3>
          <ImageUploadPicker
            value={lastUploadedUrl}
            onChange={(url) => {
              setLastUploadedUrl(url);
              setNotice("Uploaded media asset to your organization quota vault.");
            }}
            orgSlug={orgSlug}
            source="website_studio"
            label="Upload Image (Counts toward Storage Quota)"
            helperText="Stored under /uploads/orgs/... and metered in your Gate Admin storage ledger."
            showPresets={false}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-[#ECE5D8] bg-white overflow-hidden">
        <div className="px-5 py-3 border-b border-[#ECE5D8] flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0F172A]">Media Vault Files ({assets.length})</h3>
        </div>
        {assets.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No files uploaded to the organization media vault yet.
          </div>
        ) : (
          <div className="divide-y divide-[#ECE5D8]">
            {assets.map((asset) => (
              <div key={asset.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.publicUrl}
                    alt={asset.fileName}
                    className="w-12 h-12 rounded-xl object-cover border border-[#ECE5D8]"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#0F172A]">{asset.fileName}</p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {formatBytes(asset.byteSize)} · {asset.source} · {asset.publicUrl}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteAsset(asset.id)}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-[#C81E2B] cursor-pointer"
                >
                  Delete &amp; Free Quota
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0F172A]">Saved Design Studio Projects ({designs.length})</h3>
          <Link href="/studio" className="text-xs font-bold text-[#E23744] hover:underline">
            Open Design Studio →
          </Link>
        </div>
        {designs.length === 0 ? (
          <p className="text-xs text-slate-500">Save a banner or flyer in Design Studio to sync it to your workspace.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {designs.map((d) => (
              <div key={d.id} className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-3">
                <p className="text-xs font-extrabold text-[#0F172A]">{d.title}</p>
                <p className="text-[11px] text-slate-500">
                  {d.presetId} · {d.width}×{d.height}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
