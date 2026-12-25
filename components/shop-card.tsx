"use client";

import { shopImage } from "@/lib/media";
import { fromPrice, reviewScore } from "@/lib/shops";
import { inr } from "@/lib/format";
import type { Shop } from "@/lib/types";
import Link from "next/link";
import { ArrowRightIcon, btnForwardLink } from "./ui";
import { useMarket } from "./market-provider";

export function ShopCard({ shop }: { shop: Shop }) {
  const { state } = useMarket();
  const price = fromPrice(state, shop.id);
  const live = reviewScore(state.reviews, shop.id);

  return (
    <Link href={`/shops/${shop.slug}`} className="group block overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-2xs hover:shadow-md hover:border-slate-300 transition duration-200">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
        <img
          src={shopImage(shop.id, shop.category)}
          alt={shop.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute top-2.5 left-2.5">
          <span className="rounded-full bg-black/60 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
            {shop.category}
          </span>
        </div>
      </div>
      <div className="pt-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate font-display text-base font-bold text-[#0F172A] group-hover:text-[#E23744] transition">
            {shop.name}
          </h2>
          {live ? (
            <span className="shrink-0 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
              ★ {live.label}
            </span>
          ) : (
            <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#64748B]">
              New
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-[#64748B]">
          {shop.area}, Pune {price !== null ? `· From ${inr(price)}` : ""}
        </p>
        <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px]">
          <span
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              window.location.href = `/catalogue/${shop.slug}`;
            }}
            className="font-semibold text-[#64748B] hover:text-[#E23744] transition"
          >
            View Catalogue ↗
          </span>
          <span className={btnForwardLink}>
            <span>Visit Stall</span>
            <ArrowRightIcon />
          </span>
        </div>
      </div>
    </Link>
  );
}
