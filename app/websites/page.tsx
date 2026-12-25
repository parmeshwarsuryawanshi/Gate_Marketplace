"use client";

import { PlatformDesk } from "@/components/platform-desk";
import { TemplateGallery } from "@/components/builder/template-gallery";
import { StallStudio } from "@/components/stall-studio";
import { useMarket } from "@/components/market-provider";
import { postJson, refreshBoot } from "@/components/market-store";
import { Note, btnAccent, btnGhost } from "@/components/ui";
import { listHosts } from "@/lib/directory";
import { shopImage } from "@/lib/media";
import { allShops } from "@/lib/shops";
import {
  BLOCK_LABEL,
  SIGN_COLOR,
  blockOrderOf,
  gatePath,
  hiddenBlocksOf,
  stallSignOf,
  visibleBlocks,
  type AddressMode,
  type StallBlock,
  type StallSign,
} from "@/lib/stall-page";
import type { Shop } from "@/lib/types";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

export default function WebsitesPage() {
  return (
    <Suspense fallback={<p className="px-5 py-10 text-sm text-[#71717A]">Loading the platform…</p>}>
      <Websites />
    </Suspense>
  );
}

function Websites() {
  const market = useMarket();
  const router = useRouter();
  const samples = useSearchParams().get("samples") === "1";
  const templatesTab = useSearchParams().get("tab") === "templates";
  const [showTemplates, setShowTemplates] = useState(templatesTab);
  if (!market.booted) return <p className="px-5 py-10 text-sm text-[#71717A]">Loading the platform…</p>;
  const desk = market.state.account && (market.state.role === "seller" || market.state.role === "host" || market.state.role === "admin");

  if (desk && !samples) {
    return (
      <div className="space-y-6">
        <div className="mx-auto max-w-6xl px-5 pt-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 p-1 text-xs font-bold shadow-2xs">
            <button
              type="button"
              onClick={() => setShowTemplates(false)}
              className={`rounded-lg px-3 py-1.5 transition ${!showTemplates ? "bg-[#0F172A] text-white" : "text-slate-600 hover:text-slate-900"}`}
            >
              My Websites &amp; Domains
            </button>
            <button
              type="button"
              onClick={() => setShowTemplates(true)}
              className={`rounded-lg px-3 py-1.5 transition ${showTemplates ? "bg-[#E23744] text-white" : "text-slate-600 hover:text-slate-900"}`}
            >
              Browse Modifiable Templates
            </button>
          </div>
          <Link href="/studio" className={btnAccent}>
            Open Website Studio ↗
          </Link>
        </div>
        {showTemplates ? (
          <div className="mx-auto max-w-6xl px-5 pb-12">
            <TemplateGallery
              businessName={market.state.shop?.name || market.state.account?.name || "My Business"}
              existingConfig={market.state.shop?.websiteConfig}
              customTemplates={market.state.customWebsiteTemplates ?? []}
              onApplyTemplate={async (nextCfg) => {
                const res = await market.saveWebsiteConfig(nextCfg, market.state.shop?.id);
                if (res.ok) {
                  await refreshBoot();
                  router.push("/studio");
                }
              }}
              onDeleteCustomTemplate={async (tplId) => {
                const res = await postJson("/api/act", { type: "deleteCustomWebsiteTemplate", templateId: tplId });
                if (res.ok) await refreshBoot();
              }}
            />
          </div>
        ) : (
          <PlatformDesk />
        )}
      </div>
    );
  }
  return <SampleGallery />;
}
function SampleGallery() {
  const market = useMarket();
  const shops = allShops(market.state).filter((shop) => shop.id.startsWith("shop_"));
  const host = listHosts(market.events, market.state.hostProfile).find((item) => item.id === "host_amanora");
  const manager = market.state.role === "admin";

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8">
      <p className="text-xs tracking-[0.22em] text-[#71717A] uppercase">Sample websites</p>
      <h1 className="mt-2 font-display text-5xl leading-none">Four stall sites, and one host site.</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#71717A]">
        Each stall uses a different sign, block order, and address. The page customers open is still the Gate address. A saved domain or subdomain is a note on the stall.
        {manager ? " You are the admin, so you can arrange every sample here." : " Log in as admin to arrange every sample from this page. A stall owner arranges their own site from My website."}
      </p>

      <div className="mt-8 space-y-6">
        {shops.map((shop) => (
          <SampleSite key={shop.id} shop={shop} canManage={manager || market.state.shop?.id === shop.id || market.state.actorId === shop.ownerId} />
        ))}
      </div>

      {host ? (
        <article className="mt-6 rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-5">
          <p className="text-xs tracking-[0.16em] text-[#71717A] uppercase">Host website</p>
          <h2 className="mt-2 font-display text-3xl leading-none">{host.name}</h2>
          <p className="mt-2 max-w-xl text-sm leading-6">{host.bio}</p>
          <p className="mt-2 text-sm text-[#71717A]">Public page /hosts/{host.id}. The name, story, and places are the customization.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/hosts/${host.id}`} className={btnAccent}>Open the website</Link>
            {market.state.account?.hostId === host.id ? (
              <Link href="/host/profile" className={btnGhost}>Arrange it</Link>
            ) : null}
          </div>
        </article>
      ) : null}

      <p className="mt-8 text-sm">
        <Link href="/how-it-works" className="font-semibold text-[#E23744]">How a website and a market date fit together</Link>
      </p>
    </div>
  );
}

function SampleSite({ shop, canManage }: { shop: Shop; canManage: boolean }) {
  const { saveShop } = useMarket();
  const [open, setOpen] = useState(false);
  const [sign, setSign] = useState<StallSign>(stallSignOf(shop));
  const [addressMode, setAddressMode] = useState<AddressMode>(shop.addressMode ?? "gate");
  const [customDomain, setCustomDomain] = useState(shop.customDomain ?? "");
  const [blockOrder, setBlockOrder] = useState<StallBlock[]>(blockOrderOf(shop));
  const [hiddenBlocks, setHiddenBlocks] = useState<StallBlock[]>(hiddenBlocksOf(shop));
  const [note, setNote] = useState<string | null>(null);
  const color = SIGN_COLOR[stallSignOf(shop)];
  const shown = visibleBlocks(shop);

  async function save() {
    const result = await saveShop({
      shopId: shop.id,
      name: shop.name,
      category: shop.category,
      area: shop.area,
      city: shop.city,
      phone: shop.phone,
      about: shop.about,
      sign,
      addressMode,
      customDomain,
      blockOrder,
      hiddenBlocks,
    });
    setNote(result.message);
  }

  return (
    <article id={shop.id} className="grid gap-4 rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-4 sm:grid-cols-[180px_minmax(0,1fr)]">
      <img src={shopImage(shop.id, shop.category)} alt="" className="h-36 w-full rounded-xl object-cover sm:h-full" />
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-3xl leading-none">{shop.name}</h2>
          <span className="rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: color }}>{shop.category}</span>
        </div>
        <p className="mt-2 text-sm">{shop.area}. Live page {gatePath(shop.slug)}.</p>
        <p className="mt-1 text-sm text-[#71717A]">
          {shop.customDomain ? `${shop.customDomain} is saved on the stall. Gate does not register it.` : "No extra name saved. The Gate page is the website."}
        </p>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs">
          {shown.map((block) => (
            <li key={block} className="rounded-full bg-[#efe4d4] px-2 py-1">{BLOCK_LABEL[block]}</li>
          ))}
          {hiddenBlocksOf(shop).map((block) => (
            <li key={block} className="rounded-full px-2 py-1 text-[#a89888] line-through">{BLOCK_LABEL[block]}</li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/shops/${shop.slug}`} className={btnAccent}>Open the website</Link>
          {canManage ? (
            <button type="button" className={btnGhost} onClick={() => setOpen((value) => !value)}>
              {open ? "Close arrangement" : "Arrange this website"}
            </button>
          ) : null}
        </div>
        {open ? (
          <div className="mt-4">
            <StallStudio
              slug={shop.slug}
              sign={sign}
              addressMode={addressMode}
              customDomain={customDomain}
              blockOrder={blockOrder}
              hiddenBlocks={hiddenBlocks}
              onSign={setSign}
              onAddressMode={setAddressMode}
              onDomain={setCustomDomain}
              onOrder={setBlockOrder}
              onHidden={setHiddenBlocks}
            />
            <button type="button" className={`${btnAccent} mt-4`} onClick={() => void save()}>Save this website</button>
            <Note>{note}</Note>
          </div>
        ) : null}
      </div>
    </article>
  );
}
