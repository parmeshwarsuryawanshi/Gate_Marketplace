"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useMarket } from "@/components/market-provider";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { btnPrimary, btnSecondary, field, Note, Badge } from "@/components/ui";
import { inr } from "@/lib/format";
import { CATEGORIES, type Category, type Product, type Shelf } from "@/lib/types";
import { productImage } from "@/lib/media";
import { ProductCustomerViewModal } from "@/components/products/product-customer-view-modal";
import { AdvancedCatalogModal } from "@/components/products/advanced-catalog-modal";

export default function ProductsPage() {
  const {
    state,
    addProduct,
    editProduct,
    removeProduct,
    addShelf,
    editShelf,
    removeShelf,
    syncStallToWebsite,
    saveCustomCategories,
  } = useMarket();

  const [activeTab, setActiveTab] = useState<"products" | "categories">("products");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Search & Filter
  const [search, setSearch] = useState("");
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>("All");

  // Advanced Catalog & Customer View Modals
  const [advancedModalOpen, setAdvancedModalOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Create Category Modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [customCatName, setCustomCatName] = useState("");
  const [customCategories, setCustomCategories] = useState<string[]>(
    state.shop?.customCategories?.length ? state.shop.customCategories : [...CATEGORIES]
  );

  useEffect(() => {
    if (state.shop?.customCategories && state.shop.customCategories.length > 0) {
      setCustomCategories(state.shop.customCategories);
    }
  }, [state.shop?.customCategories]);

  // Create Shelf Modal
  const [shelfModalOpen, setShelfModalOpen] = useState(false);
  const [shelfNameInput, setShelfNameInput] = useState("");
  const [editingShelfItem, setEditingShelfItem] = useState<Shelf | null>(null);

  const shop = state.shop;
  const products = useMemo(() => {
    if (!shop) return state.products;
    return state.products.filter((p) => p.shopId === shop.id);
  }, [state.products, shop]);

  const shelves = shop?.shelves ?? [];

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCatFilter === "All" || p.category === selectedCatFilter;
      const matchSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.sku && p.sku.toLowerCase().includes(search.toLowerCase())) ||
        (p.detail && p.detail.toLowerCase().includes(search.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [products, selectedCatFilter, search]);

  const openAddProduct = () => {
    setEditingProduct(null);
    setAdvancedModalOpen(true);
  };

  const openEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setAdvancedModalOpen(true);
  };

  const handleAdvancedProductSubmit = async (data: {
    productId?: string;
    name: string;
    price: number;
    discountPrice?: number;
    category: string;
    shelfId?: string;
    stock: number;
    sku?: string;
    detail: string;
    image?: string;
    attributes: Record<string, string | number | boolean>;
  }) => {
    setFeedback(null);
    if (data.productId) {
      const res = await editProduct({
        productId: data.productId,
        name: data.name,
        price: data.price,
        discountPrice: data.discountPrice,
        category: data.category,
        shelfId: data.shelfId,
        stock: data.stock,
        sku: data.sku,
        detail: data.detail,
        image: data.image,
        attributes: data.attributes as Record<string, string | number>,
      });
      setFeedback(res.message);
    } else {
      const res = await addProduct({
        name: data.name,
        price: data.price,
        discountPrice: data.discountPrice,
        category: data.category,
        shelfId: data.shelfId,
        stock: data.stock,
        sku: data.sku,
        detail: data.detail,
        image: data.image,
        attributes: data.attributes as Record<string, string | number>,
      });
      setFeedback(res.message);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove "${name}" from your catalog?`)) return;
    setFeedback(null);
    const res = await removeProduct(id);
    setFeedback(res.message);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = customCatName.trim();
    if (!name) return;
    if (customCategories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      setFeedback(`Category "${name}" already exists.`);
      return;
    }
    const next = [...customCategories, name];
    setCustomCategories(next);
    setCustomCatName("");
    setCategoryModalOpen(false);
    const res = await saveCustomCategories(next);
    setFeedback(res.ok ? `Category "${name}" saved. You can now assign products to it.` : res.message);
  };

  const handleCreateShelf = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = shelfNameInput.trim();
    if (!name) return;
    setFeedback(null);
    if (editingShelfItem) {
      const res = await editShelf({ shelfId: editingShelfItem.id, name });
      setFeedback(res.message);
    } else {
      const res = await addShelf(name);
      setFeedback(res.message);
    }
    setShelfNameInput("");
    setEditingShelfItem(null);
    setShelfModalOpen(false);
  };

  const handleDeleteShelf = async (id: string, name: string) => {
    if (!confirm(`Delete collection shelf "${name}"? Products inside will remain in your catalog.`)) return;
    setFeedback(null);
    const res = await removeShelf(id);
    setFeedback(res.message);
  };

  const handleSyncWebsite = async () => {
    setFeedback(null);
    const res = await syncStallToWebsite();
    setFeedback(res.message);
  };

  return (
    <DashboardLayout
      title="Products & Categories Manager"
      subtitle="Organize your product catalogue, create custom categories, manage collection shelves, and sync with your digital storefront."
      actions={
        <div className="flex items-center gap-2">
          {activeTab === "products" ? (
            <button onClick={openAddProduct} className={btnPrimary}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add New Product
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button onClick={() => { setEditingShelfItem(null); setShelfNameInput(""); setShelfModalOpen(true); }} className={btnSecondary}>
                + New Shelf Collection
              </button>
              <button onClick={() => setCategoryModalOpen(true)} className={btnPrimary}>
                + New Category
              </button>
            </div>
          )}
        </div>
      }
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <Note>{feedback}</Note>

        {/* Tab Switcher */}
        <div className="flex items-center justify-between border-b border-zinc-200/80 pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("products")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === "products"
                  ? "bg-[#E23744] text-white shadow-xs"
                  : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              All Products ({products.length})
            </button>
            <button
              onClick={() => setActiveTab("categories")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === "categories"
                  ? "bg-[#E23744] text-white shadow-xs"
                  : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              Categories &amp; Shelves ({customCategories.length + shelves.length})
            </button>
          </div>

          <button
            onClick={handleSyncWebsite}
            className="text-xs font-semibold text-[#E23744] hover:text-[#CB202D] flex items-center gap-1.5"
            title="Update storefront and website studio with latest catalogue data"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Sync with Website Studio
          </button>
        </div>

        {/* TAB 1: ALL PRODUCTS */}
        {activeTab === "products" && (
          <div className="space-y-4">
            {/* Filter and Search Bar */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider shrink-0 mr-1">
                  Category:
                </span>
                <select
                  value={selectedCatFilter}
                  onChange={(e) => setSelectedCatFilter(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 outline-none"
                >
                  <option value="All">All Categories ({products.length})</option>
                  {customCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:w-72">
                <input
                  type="text"
                  placeholder="Search products by name or SKU..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={field}
                />
              </div>
            </div>

            {/* Customer View & Catalog Tip Banner */}
            <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white p-3.5 px-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <div>
                  <span className="font-bold text-white">Customer View Simulation Active:</span>
                  <span className="text-slate-300 ml-1">
                    Click <strong>&quot;View&quot;</strong> on any product to see its Desktop &amp; Mobile storefront presentation with live price, variants, specs, and add-to-cart simulation.
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={openAddProduct}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs transition shadow-xs flex items-center gap-1.5"
              >
                <span>+ Create Advanced Product</span>
              </button>
            </div>

            {/* Products Table */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden shadow-xs">
              {filteredProducts.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="mx-auto w-12 h-12 rounded-full bg-red-50 text-[#E23744] flex items-center justify-center mb-3">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-900">No products found</h3>
                  <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                    {search || selectedCatFilter !== "All"
                      ? "No products matched your current filters. Try resetting search or category."
                      : "Start adding products to your stall to display them in your digital storefront, website, and POS register."}
                  </p>
                  <button onClick={openAddProduct} className={`${btnPrimary} mt-4`}>
                    Add First Product
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-50/70 border-b border-zinc-100 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5">Product</th>
                        <th className="px-6 py-3.5">Category &amp; Shelf</th>
                        <th className="px-6 py-3.5">Price</th>
                        <th className="px-6 py-3.5">Stock</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {filteredProducts.map((p) => {
                        const shelf = shelves.find((s) => s.id === p.shelfId);
                        const mrp = p.discountPrice || (p.price > 100 ? Math.round(p.price * 1.25) : p.price);
                        const hasDiscount = mrp > p.price;
                        const attrs = (p.attributes || {}) as Record<string, string | number | boolean>;
                        return (
                          <tr key={p.id} className="hover:bg-zinc-50/50 transition group">
                            <td className="px-6 py-4">
                              <div
                                onClick={() => setViewingProduct(p)}
                                className="flex items-center gap-3 cursor-pointer"
                                title="Click to view live customer presentation"
                              >
                                <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200 group-hover:border-slate-900 transition shadow-2xs">
                                  <img
                                    src={productImage(p.category || shop?.category || "Handmade", p.id, p.image)}
                                    alt={p.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                    <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 text-white rounded-full p-1 text-[9px]">
                                      👁️
                                    </span>
                                  </div>
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-zinc-900 group-hover:text-[#E23744] transition-colors truncate flex items-center gap-1.5">
                                    <span>{p.name}</span>
                                    {attrs.guarantee ? (
                                      <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                        {String(attrs.guarantee)}
                                      </span>
                                    ) : null}
                                  </p>
                                  <p className="text-xs text-zinc-500 truncate">{p.detail || "Click 'View' to see customer storefront layout"}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1">
                                <Badge variant="primary">{p.category || shop?.category || "General"}</Badge>
                                {shelf && (
                                  <span className="text-[11px] text-zinc-500">
                                    Shelf: <strong>{shelf.name}</strong>
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className="font-bold text-zinc-900">{inr(p.price)}</span>
                                {hasDiscount && (
                                  <span className="text-[11px] text-zinc-400 line-through">
                                    {inr(mrp)}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                {p.stock ?? 10} in stock
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {/* Customer View Action with Eye Icon */}
                                <button
                                  type="button"
                                  onClick={() => setViewingProduct(p)}
                                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-slate-950 bg-slate-100 hover:bg-slate-200/90 px-3 py-1.5 rounded-xl border border-slate-200 transition shadow-2xs active:scale-95"
                                  title="View how customers see this product on your live storefront"
                                >
                                  <svg className="w-3.5 h-3.5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                  <span>View</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openEditProduct(p)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-xl border border-blue-200 transition"
                                  title="Edit catalog attributes &amp; functionalities"
                                >
                                  <svg className="w-3 h-3 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                  </svg>
                                  <span>Edit</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(p.id, p.name)}
                                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-2.5 py-1.5 rounded-xl hover:bg-rose-50 transition"
                                  title="Remove product"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORIES & SHELVES */}
        {activeTab === "categories" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Product Categories */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div>
                  <h3 className="font-bold text-base text-zinc-900">Product Categories</h3>
                  <p className="text-xs text-zinc-500">Taxonomy used across website filters and marketplace search</p>
                </div>
                <button
                  onClick={() => setCategoryModalOpen(true)}
                  className="text-xs font-bold text-[#E23744] hover:text-[#CB202D]"
                >
                  + Add Category
                </button>
              </div>

              <div className="divide-y divide-zinc-100 max-h-96 overflow-y-auto pr-1">
                {customCategories.map((cat) => {
                  const count = products.filter((p) => p.category === cat).length;
                  return (
                    <div key={cat} className="py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#E23744]" />
                        <span className="text-xs font-semibold text-zinc-900">{cat}</span>
                      </div>
                      <span className="text-[11px] font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                        {count} products
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Stall Shelves / Collections */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div>
                  <h3 className="font-bold text-base text-zinc-900">Stall Shelves &amp; Collections</h3>
                  <p className="text-xs text-zinc-500">Group items into featured sections on your digital storefront</p>
                </div>
                <button
                  onClick={() => { setEditingShelfItem(null); setShelfNameInput(""); setShelfModalOpen(true); }}
                  className="text-xs font-bold text-[#E23744] hover:text-[#CB202D]"
                >
                  + Add Shelf
                </button>
              </div>

              {shelves.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-400">
                  No shelves created yet. Create shelves like &quot;Festive Offers&quot;, &quot;New Arrivals&quot;, or &quot;Signature Bestsellers&quot;.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {shelves.map((shelf) => {
                    const count = products.filter((p) => p.shelfId === shelf.id).length;
                    return (
                      <div key={shelf.id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-zinc-900">{shelf.name}</p>
                          <p className="text-[11px] text-zinc-500">{count} products assigned</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => { setEditingShelfItem(shelf); setShelfNameInput(shelf.name); setShelfModalOpen(true); }}
                            className="text-xs text-[#E23744] hover:text-[#CB202D] font-semibold"
                          >
                            Rename
                          </button>
                          <button
                            onClick={() => handleDeleteShelf(shelf.id, shelf.name)}
                            className="text-xs text-rose-600 hover:text-rose-700 font-semibold"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Customer Storefront View Modal */}
      {viewingProduct && (
        <ProductCustomerViewModal
          product={viewingProduct}
          shop={shop}
          onClose={() => setViewingProduct(null)}
          onEdit={(p) => {
            setViewingProduct(null);
            openEditProduct(p);
          }}
        />
      )}

      {/* Advanced Catalog Architect Modal */}
      <AdvancedCatalogModal
        isOpen={advancedModalOpen}
        editingProduct={editingProduct}
        shelves={shelves}
        customCategories={customCategories}
        shopCategory={shop?.category}
        onClose={() => setAdvancedModalOpen(false)}
        onSubmit={handleAdvancedProductSubmit}
        onOpenNewCategory={() => setCategoryModalOpen(true)}
        onOpenNewShelf={() => {
          setEditingShelfItem(null);
          setShelfNameInput("");
          setShelfModalOpen(true);
        }}
      />

      {/* Create Category Modal */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h3 className="text-base font-bold text-zinc-900">Add New Category</h3>
              <button onClick={() => setCategoryModalOpen(false)} className="text-zinc-400 hover:text-zinc-700">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Organic Cosmetics or Handloom Silks"
                  value={customCatName}
                  onChange={(e) => setCustomCatName(e.target.value)}
                  className={field}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
                <button type="button" onClick={() => setCategoryModalOpen(false)} className={btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={btnPrimary}>
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Shelf Modal */}
      {shelfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h3 className="text-base font-bold text-zinc-900">
                {editingShelfItem ? "Rename Shelf Collection" : "New Shelf Collection"}
              </h3>
              <button onClick={() => setShelfModalOpen(false)} className="text-zinc-400 hover:text-zinc-700">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateShelf} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Collection Shelf Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Festive Gift Hampers or Chef Specials"
                  value={shelfNameInput}
                  onChange={(e) => setShelfNameInput(e.target.value)}
                  className={field}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
                <button type="button" onClick={() => setShelfModalOpen(false)} className={btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={btnPrimary}>
                  Save Collection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

