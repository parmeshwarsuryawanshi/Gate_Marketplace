"use client";

import { ShopCard } from "@/components/shop-card";
import { chip } from "@/components/ui";
import { useMarket } from "@/components/market-provider";
import { allShops, productsFor } from "@/lib/shops";
import { CATEGORIES, type Category } from "@/lib/types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export function ShopsBoard() {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const area = (params.get("area") ?? "").trim();
  const requested = params.get("cat");
  const cat: Category | null = CATEGORIES.some((item) => item === requested) ? (requested as Category) : null;
  const { state } = useMarket();
  const shops = allShops(state).filter((shop) => {
    if (cat && shop.category !== cat) return false;
    if (area && shop.area.toLowerCase() !== area.toLowerCase()) return false;
    if (!q) return true;
    return [shop.name, shop.about, shop.area, shop.category, ...productsFor(state, shop.id).map((product) => product.name)]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6">
      <h1 className="text-[28px] font-semibold">Delivery stalls in Pune</h1>
      <p className="mt-1 text-sm text-[#696969]">
        {cat ? cat : "All stalls"}
        {area ? ` · ${area}` : ""}
        {q ? ` · “${params.get("q")}”` : ""}
      </p>
      <div className="mt-4 flex gap-2 overflow-x-auto">
        <Link href="/shops" className={chip(!cat)}>
          All
        </Link>
        {CATEGORIES.map((item) => (
          <Link key={item} href={`/shops?cat=${encodeURIComponent(item)}`} className={chip(cat === item)}>
            {item}
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {shops.map((shop) => (
          <ShopCard key={shop.id} shop={shop} />
        ))}
      </div>
      {shops.length === 0 ? <p className="mt-6 text-sm text-muted">No shop matches that search.</p> : null}
    </div>
  );
}
