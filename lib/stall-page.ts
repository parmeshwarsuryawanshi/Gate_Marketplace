import type { Shop } from "./types";

export const STALL_BLOCKS = ["story", "menu", "markets", "contact"] as const;
export type StallBlock = (typeof STALL_BLOCKS)[number];

export const STALL_SIGNS = ["tomato", "saffron", "leaf", "indigo"] as const;
export type StallSign = (typeof STALL_SIGNS)[number];

export type AddressMode = "gate" | "subdomain" | "connect" | "request";

export const BLOCK_LABEL: Record<StallBlock, string> = {
  story: "The stall story",
  menu: "What you sell",
  markets: "Markets nearby",
  contact: "Call and WhatsApp",
};

export const SIGN_COLOR: Record<StallSign, string> = {
  tomato: "#E23744",
  saffron: "#e23744",
  leaf: "#1f7a4d",
  indigo: "#243e73",
};

export function isStallBlock(value: unknown): value is StallBlock {
  return typeof value === "string" && (STALL_BLOCKS as readonly string[]).includes(value);
}

export function isStallSign(value: unknown): value is StallSign {
  return typeof value === "string" && (STALL_SIGNS as readonly string[]).includes(value);
}

export function isAddressMode(value: unknown): value is AddressMode {
  return value === "gate" || value === "subdomain" || value === "connect" || value === "request";
}

export function cleanSiteLabel(value: string) {
  const label = value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .replace(/\.gate$/, "")
    .replace(/\.$/, "");
  if (!/^[a-z0-9]([a-z0-9-]{0,30}[a-z0-9])?$/.test(label)) return "";
  return `${label}.gate`;
}

export function cleanDomain(value: string) {
  const host = value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .replace(/\.$/, "");
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(host)) return "";
  return host;
}

export function stallSignOf(shop: Pick<Shop, "sign" | "category">): StallSign {
  if (isStallSign(shop.sign)) return shop.sign;
  if (shop.category === "Plants") return "leaf";
  if (shop.category === "Clothing" || shop.category === "Jewellery" || shop.category === "Accessories") return "indigo";
  if (shop.category === "Home food") return "saffron";
  return "tomato";
}

export function blockOrderOf(shop: Pick<Shop, "blockOrder">): StallBlock[] {
  const picked = (shop.blockOrder ?? []).filter(isStallBlock);
  const rest = STALL_BLOCKS.filter((block) => !picked.includes(block));
  return [...picked, ...rest];
}

export function hiddenBlocksOf(shop: Pick<Shop, "hiddenBlocks">): StallBlock[] {
  return (shop.hiddenBlocks ?? []).filter(isStallBlock);
}

export function visibleBlocks(shop: Pick<Shop, "blockOrder" | "hiddenBlocks">) {
  const hidden = new Set(hiddenBlocksOf(shop));
  return blockOrderOf(shop).filter((block) => !hidden.has(block));
}

export function gatePath(slug: string) {
  return `/shops/${slug}`;
}
