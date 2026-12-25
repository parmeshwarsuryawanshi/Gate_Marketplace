"use client";

import { useMarket } from "@/components/market-provider";
import { btnAccent } from "@/components/ui";
import { inr } from "@/lib/format";
import React, { useState } from "react";

export function BulkProductImporter({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const { addProduct } = useMarket();
  const [csvText, setCsvText] = useState("");
  const [parsedRows, setParsedRows] = useState<
    Array<{ name: string; price: number; detail: string; valid: boolean; error?: string }>
  >([]);
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleParse = () => {
    if (!csvText.trim()) {
      setParsedRows([]);
      return;
    }
    const lines = csvText.trim().split("\n");
    const parsed = lines.map((line, idx) => {
      // support comma or tab separated
      const parts = line.includes("\t") ? line.split("\t") : line.split(",");
      const name = parts[0]?.trim() || "";
      const rawPrice = parts[1]?.trim().replace(/[^0-9.]/g, "") || "";
      const price = Number(rawPrice);
      const detail = parts.slice(2).join(", ").trim() || "Handcrafted creation";

      if (!name) {
        return { name: `Item #${idx + 1}`, price: 0, detail, valid: false, error: "Missing product name" };
      }
      if (!Number.isFinite(price) || price <= 0) {
        return { name, price: 0, detail, valid: false, error: "Invalid price" };
      }
      return { name, price, detail, valid: true };
    });

    setParsedRows(parsed);
  };

  const handleImportAll = async () => {
    const validRows = parsedRows.filter((r) => r.valid);
    if (validRows.length === 0) return;
    setImporting(true);
    setImportStatus(null);
    let count = 0;
    try {
      for (const row of validRows) {
        const res = await addProduct({
          name: row.name,
          price: row.price,
          detail: row.detail,
        });
        if (res.ok) count++;
      }
      setImportStatus(`Successfully imported ${count} products to your store catalogue!`);
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1400);
    } catch {
      setImportStatus("Error occurred while importing products.");
    } finally {
      setImporting(false);
    }
  };

  const loadSample = () => {
    setCsvText(`Royal Solitaire Ring, 2499, 18K Gold Finish · VVS Certified
Classic Cotton Kurti, 1299, Handblock Bagru print · Pure cotton
Organic Dark Truffles, 499, 70% Cocoa handmade artisanal box
Indoor Jade Succulent, 349, Ceramic pot included with care guide`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[#1C1C1C]">Bulk Product Catalogue Importer</h3>
            <p className="text-xs text-[#71717A]">
              Paste CSV or spreadsheet rows to ingest multiple products at once with instant validation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F8F8F8] text-sm font-bold text-[#71717A] hover:text-black"
          >
            ✕
          </button>
        </div>

        {/* INPUT AREA */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#52525B]">
              Paste CSV Data (Format: Name, Price, Description)
            </label>
            <button
              type="button"
              onClick={loadSample}
              className="text-xs font-bold text-[#E23744] hover:underline"
            >
              Load Sample Template
            </button>
          </div>
          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="e.g. Royal Solitaire Ring, 2499, 18K Gold Plated"
            className="w-full rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-3 font-mono text-xs text-[#1C1C1C] outline-none focus:bg-white focus:border-[#1C1C1C]"
          />
          <button
            type="button"
            onClick={handleParse}
            className="rounded-xl border border-[#E4E4E7] bg-white px-4 py-1.5 text-xs font-bold text-[#1C1C1C] hover:bg-[#F8F8F8]"
          >
            Validate &amp; Preview Rows
          </button>
        </div>

        {/* VALIDATION PREVIEW TABLE */}
        {parsedRows.length > 0 ? (
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1C1C1C]">
                Preview ({parsedRows.filter((r) => r.valid).length} valid of {parsedRows.length} rows)
              </span>
            </div>
            <div className="max-h-56 overflow-y-auto rounded-2xl border border-stone-200 divide-y divide-stone-100 text-xs">
              {parsedRows.map((row, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between p-2.5 ${
                    row.valid ? "bg-white" : "bg-red-50 text-red-900"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold truncate text-[#1C1C1C]">{row.name}</p>
                    <p className="text-[11px] text-[#71717A] truncate">{row.detail}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono font-bold text-[#E23744]">
                      {row.valid ? inr(row.price) : "Error"}
                    </span>
                    {row.valid ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                        ✓ Valid
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                        {row.error}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {importStatus ? (
          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-300 p-2 text-center text-xs font-bold text-emerald-800">
            {importStatus}
          </div>
        ) : null}

        {/* ACTIONS */}
        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#E4E4E7] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-bold text-[#52525B]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImportAll}
            disabled={importing || parsedRows.filter((r) => r.valid).length === 0}
            className={`${btnAccent} px-6 py-2 text-xs font-bold shadow-xs disabled:opacity-40`}
          >
            {importing ? "Importing…" : `Import ${parsedRows.filter((r) => r.valid).length} Products ✓`}
          </button>
        </div>
      </div>
    </div>
  );
}

