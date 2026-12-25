"use client";

import { field } from "@/components/ui";
import {
  BLOCK_LABEL,
  SIGN_COLOR,
  STALL_SIGNS,
  gatePath,
  type AddressMode,
  type StallBlock,
  type StallSign,
} from "@/lib/stall-page";
import { useState } from "react";

export function StallStudio({
  slug,
  sign,
  addressMode,
  customDomain,
  blockOrder,
  hiddenBlocks,
  onSign,
  onAddressMode,
  onDomain,
  onOrder,
  onHidden,
}: {
  slug: string | null;
  sign: StallSign;
  addressMode: AddressMode;
  customDomain: string;
  blockOrder: StallBlock[];
  hiddenBlocks: StallBlock[];
  onSign: (sign: StallSign) => void;
  onAddressMode: (mode: AddressMode) => void;
  onDomain: (domain: string) => void;
  onOrder: (order: StallBlock[]) => void;
  onHidden: (hidden: StallBlock[]) => void;
}) {
  const [drag, setDrag] = useState<StallBlock | null>(null);

  function dropOn(target: StallBlock) {
    if (!drag || drag === target) return;
    const next = blockOrder.filter((block) => block !== drag);
    const index = next.indexOf(target);
    next.splice(index, 0, drag);
    onOrder(next);
    setDrag(null);
  }

  function toggle(block: StallBlock) {
    onHidden(hiddenBlocks.includes(block) ? hiddenBlocks.filter((item) => item !== block) : [...hiddenBlocks, block]);
  }

  return (
    <section id="page" className="mt-8 rounded-3xl bg-white border border-slate-200 p-6 text-slate-900 shadow-sm">
      <p className="text-xs font-semibold tracking-[0.16em] text-[#E23744] uppercase">Your stall website</p>
      <h2 className="mt-1 text-[22px] font-bold text-slate-900">Arrange the page. Keep the address.</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
        Drag a block to move it. Hide what you do not want on the public page. The Gate address works as soon as you save. A domain name saved here is a note. Gate does not register it or change DNS.
      </p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div>
          <p className="text-sm font-semibold text-slate-900">Stall sign</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {STALL_SIGNS.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={item}
                onClick={() => onSign(item)}
                className="h-9 w-9 rounded-full ring-2 ring-offset-2 ring-offset-white"
                style={{ background: SIGN_COLOR[item], boxShadow: sign === item ? "0 0 0 2px #0F172A" : undefined }}
              />
            ))}
          </div>
          <p className="mt-5 text-sm font-semibold text-slate-900">Address</p>
          <div className="mt-2 grid gap-2 text-sm">
            {(
              [
                ["gate", "Website on Gate"],
                ["subdomain", "Remember a subdomain"],
                ["connect", "Remember a domain I own"],
                ["request", "Remember a name I might buy"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onAddressMode(id)}
                className={addressMode === id ? "rounded-xl bg-red-50 border border-[#E23744]/40 px-3 py-2 text-left font-bold text-[#E23744]" : "rounded-xl border border-slate-200 px-3 py-2 text-left text-slate-600 hover:bg-slate-50"}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="rounded-xl bg-slate-50 px-3.5 py-2 text-sm border border-slate-200 text-slate-600">
            Live now at <span className="font-semibold text-slate-900">{slug ? gatePath(slug) : "/shops/your-stall"}</span>
          </p>
          {addressMode !== "gate" ? (
            <label className="mt-3 block text-sm text-slate-700">
              {addressMode === "subdomain" ? "Subdomain to remember" : addressMode === "connect" ? "Domain name to remember" : "Name you might buy later"}
              <input
                className={`${field} mt-1 text-[#0F172A]`}
                placeholder={addressMode === "subdomain" ? "kaju" : "kajukatli.com"}
                value={customDomain}
                onChange={(input) => onDomain(input.target.value)}
              />
            </label>
          ) : (
            <p className="mt-3 text-sm text-slate-600">This page is the website. Customers order at the Gate address. A saved domain is only a note.</p>
          )}
          {addressMode !== "gate" ? (
            <p className="mt-2 text-xs text-slate-500">Gate stores this name. It does not register a domain or point DNS at the page.</p>
          ) : null}
          <ul className="mt-4 space-y-2">
            {blockOrder.map((block) => {
              const hidden = hiddenBlocks.includes(block);
              return (
                <li
                  key={block}
                  draggable
                  onDragStart={() => setDrag(block)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => dropOn(block)}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-3 py-3 text-[#0F172A] shadow-2xs"
                >
                  <span className="flex items-center gap-3">
                    <span className="cursor-grab text-slate-400" aria-hidden="true">
                      ::
                    </span>
                    <span className={hidden ? "text-slate-400 line-through" : "font-semibold"}>{BLOCK_LABEL[block]}</span>
                  </span>
                  <button type="button" className="text-sm font-semibold text-slate-700 hover:text-[#E23744]" onClick={() => toggle(block)}>
                    {hidden ? "Show" : "Hide"}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-slate-500">Drag a row onto another row to change the order.</p>
        </div>
      </div>
    </section>
  );
}
