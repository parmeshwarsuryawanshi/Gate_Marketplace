"use client";

import React, { useState, useMemo } from "react";
import { useMarket } from "@/components/market-provider";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { btnPrimary, btnSecondary, field, Note, Badge } from "@/components/ui";
import { inr } from "@/lib/format";
import type { Product } from "@/lib/types";

export default function InventoryPage() {
  const { state, adjustStock, bulkImportProducts } = useMarket();
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filter & Search
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "low" | "out">("all");

  // Stock Adjustment Modal
  const [adjustModalProduct, setAdjustModalProduct] = useState<Product | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState("Received stock");
  const [movementType, setMovementType] = useState<"received" | "adjustment" | "waste" | "return">("received");

  // Bulk Import Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [csvText, setCsvText] = useState("");

  const shop = state.shop;
  const products = useMemo(() => {
    if (!shop) return state.products;
    return state.products.filter((p) => p.shopId === shop.id);
  }, [state.products, shop]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.sku && p.sku.toLowerCase().includes(search.toLowerCase())) ||
        (p.barcode && p.barcode.toLowerCase().includes(search.toLowerCase()));

      const stock = p.stock ?? 10;
      const threshold = p.lowStockAlert ?? 5;

      if (tab === "low") return matchesSearch && stock > 0 && stock <= threshold;
      if (tab === "out") return matchesSearch && stock === 0;
      return matchesSearch;
    });
  }, [products, search, tab]);

  // Inventory Totals
  const totalStockUnits = products.reduce((acc, p) => acc + (p.stock ?? 10), 0);
  const totalValuation = products.reduce((acc, p) => acc + (p.price * (p.stock ?? 10)), 0);
  const lowStockCount = products.filter((p) => (p.stock ?? 10) > 0 && (p.stock ?? 10) <= (p.lowStockAlert ?? 5)).length;
  const outOfStockCount = products.filter((p) => (p.stock ?? 10) === 0).length;

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModalProduct || adjustDelta === 0) return;
    setFeedback(null);
    const res = await adjustStock({
      productId: adjustModalProduct.id,
      delta: adjustDelta,
      movementType,
      reason: adjustReason,
    });
    setFeedback(res.message);
    if (res.ok) {
      setAdjustModalProduct(null);
      setAdjustDelta(0);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!csvText.trim()) return;

    // Parse simple CSV/TSV format: Name, Price, Category, Stock, SKU
    const lines = csvText.trim().split("\n");
    const parsed: Array<Record<string, unknown>> = [];

    for (const line of lines) {
      const parts = line.split(/[,\t]/).map((s) => s.trim());
      if (parts.length >= 2) {
        // Skip header row if present
        if (parts[0].toLowerCase() === "name" || parts[0].toLowerCase() === "product") continue;
        parsed.push({
          name: parts[0],
          price: Number(parts[1]) || 0,
          category: parts[2] || shop?.category || "General",
          stock: parts[3] ? Number(parts[3]) : 10,
          sku: parts[4] || undefined,
        });
      }
    }

    if (parsed.length === 0) {
      setFeedback("No valid product rows found. Format: Name, Price, Category, Stock, SKU");
      return;
    }

    const res = await bulkImportProducts(parsed);
    setFeedback(res.message);
    if (res.ok) {
      setCsvText("");
      setImportModalOpen(false);
    }
  };

  return (
    <DashboardLayout
      title="Central Inventory Management"
      subtitle="Track stock levels, record warehouse movements, configure low-stock alerts, and import products in bulk."
      actions={
        <div className="flex items-center gap-2">
          <button onClick={() => setImportModalOpen(true)} className={btnSecondary}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Bulk CSV Import
          </button>
        </div>
      }
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <Note>{feedback}</Note>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Total Catalogue Items</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{products.length}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Total Units in Stock</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{totalStockUnits}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Inventory Valuation</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{inr(totalValuation)}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Low & Out of Stock</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-2xl font-bold text-amber-600">{lowStockCount}</span>
              <span className="text-xs text-zinc-400">low</span>
              <span className="text-2xl font-bold text-rose-600 ml-2">{outOfStockCount}</span>
              <span className="text-xs text-zinc-400">out</span>
            </div>
          </div>
        </div>

        {/* Filters & Search Bar */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setTab("all")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                tab === "all" ? "bg-[#0F172A] text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              All Items ({products.length})
            </button>
            <button
              onClick={() => setTab("low")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                tab === "low" ? "bg-amber-600 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              Low Stock Alert ({lowStockCount})
            </button>
            <button
              onClick={() => setTab("out")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                tab === "out" ? "bg-rose-600 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              Out of Stock ({outOfStockCount})
            </button>
          </div>

          <div className="w-full sm:w-72">
            <input
              type="text"
              placeholder="Search by product, SKU, or barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={field}
            />
          </div>
        </div>

        {/* Inventory Product Table */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50/70 border-b border-zinc-100 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Product Details</th>
                  <th className="px-6 py-3.5">SKU / Code</th>
                  <th className="px-6 py-3.5">Price</th>
                  <th className="px-6 py-3.5">Stock Level</th>
                  <th className="px-6 py-3.5">Stock Value</th>
                  <th className="px-6 py-3.5 text-right">Quick Adjustment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredProducts.map((p) => {
                  const stock = p.stock ?? 10;
                  const threshold = p.lowStockAlert ?? 5;
                  const isLow = stock > 0 && stock <= threshold;
                  const isOut = stock === 0;

                  return (
                    <tr key={p.id} className="hover:bg-zinc-50/50 transition">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-zinc-900">{p.name}</div>
                        <div className="text-xs text-zinc-500">{p.category || "General"} · {p.unit || "unit"}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded">
                          {p.sku || p.barcode || `PRD-${p.id.slice(-4)}`}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-semibold text-zinc-900">{inr(p.price)}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className={`text-base font-bold ${isOut ? "text-rose-600" : isLow ? "text-amber-600" : "text-emerald-700"}`}>
                            {stock}
                          </span>
                          {isOut ? (
                            <Badge variant="danger">OUT OF STOCK</Badge>
                          ) : isLow ? (
                            <Badge variant="warning">LOW STOCK</Badge>
                          ) : (
                            <Badge variant="success">IN STOCK</Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-zinc-700">{inr(p.price * stock)}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => {
                            setAdjustModalProduct(p);
                            setAdjustDelta(0);
                            setAdjustReason("Received new inventory");
                            setMovementType("received");
                          }}
                          className="text-xs font-semibold text-[#0F172A] hover:text-[#CB202D] px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 transition"
                        >
                          Adjust Stock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Stock Movements / Audit Log */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-zinc-900 mb-3">Recent Stock Movements Log</h3>
          {(state.stockMovements ?? []).length === 0 ? (
            <p className="text-xs text-zinc-500">No stock movement logs recorded yet. Adjustments or sales will appear here.</p>
          ) : (
            <div className="space-y-2">
              {(state.stockMovements ?? []).slice(-5).reverse().map((m) => (
                <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 text-xs">
                  <div>
                    <span className="font-semibold text-zinc-900">{m.productName}</span>
                    <span className="text-zinc-500 ml-2">({m.reason})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`font-bold ${m.delta > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      {m.delta > 0 ? `+${m.delta}` : m.delta} units
                    </span>
                    <span className="text-zinc-400">{new Date(m.at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {adjustModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h3 className="text-base font-bold text-zinc-900">Adjust Stock: {adjustModalProduct.name}</h3>
              <button onClick={() => setAdjustModalProduct(null)} className="text-zinc-400 hover:text-zinc-700">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Current Stock</label>
                <p className="text-xl font-bold text-zinc-900">{adjustModalProduct.stock ?? 10} units</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Movement Type</label>
                <select
                  value={movementType}
                  onChange={(e) => setMovementType(e.target.value as "received" | "adjustment" | "waste" | "return")}
                  className={field}
                >
                  <option value="received">Received Goods (+) </option>
                  <option value="adjustment">Count Audit Adjustment (+ / -)</option>
                  <option value="waste">Damaged / Expired / Waste (-)</option>
                  <option value="return">Customer Return (+)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Quantity Delta (+ or -)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 20 or -5"
                  value={adjustDelta || ""}
                  onChange={(e) => setAdjustDelta(Number(e.target.value))}
                  className={field}
                />
                <p className="text-[11px] text-zinc-500 mt-1">
                  New stock will become:{" "}
                  <strong>{Math.max(0, (adjustModalProduct.stock ?? 10) + adjustDelta)}</strong> units
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Reason / Reference</label>
                <input
                  type="text"
                  placeholder="e.g. Supplier invoice PO-992 or weekend physical count"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className={field}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
                <button type="button" onClick={() => setAdjustModalProduct(null)} className={btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={btnPrimary}>
                  Save Stock Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h3 className="text-base font-bold text-zinc-900">Bulk Product CSV Import</h3>
              <button onClick={() => setImportModalOpen(false)} className="text-zinc-400 hover:text-zinc-700">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleBulkImport} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Paste CSV / TSV Rows (Name, Price, Category, Stock, SKU)
                </label>
                <textarea
                  rows={6}
                  required
                  placeholder={`Organic Almond Butter, 350, Grocery, 40, ALM-01\nSilk Embroidered Scarf, 850, Fashion, 15, SLK-99\nHandcrafted Clay Pot, 220, Home and Living, 50, CLP-04`}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className={`${field} font-mono text-xs`}
                />
                <p className="text-[11px] text-zinc-500 mt-1">
                  You can copy and paste rows directly from Microsoft Excel, Google Sheets, or CSV files.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
                <button type="button" onClick={() => setImportModalOpen(false)} className={btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={btnPrimary}>
                  Import Products Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

