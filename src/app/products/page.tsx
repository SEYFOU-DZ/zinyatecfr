'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Package,
  Megaphone,
  ShoppingBag,
  Pencil,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import ProductFormModal from '@/components/products/ProductFormModal';
import CreateOrderModal from '@/components/orders/CreateOrderModal';
import AdSpendModal from '@/components/products/AdSpendModal';
import ProductDetailModal from '@/components/products/ProductDetailModal';
import { useApp } from '@/context/AppContext';
import { CATEGORY_PRESETS } from '@/lib/i18n';
import { apiFetch, Product } from '@/lib/api';

export default function ProductsPage() {
  const { user, t } = useApp();
  const isSupplierOnly = Boolean(user?.isSupplier && !user?.isAdmin && !user?.isModerator);
  const [products, setProducts] = useState<Product[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [sellProduct, setSellProduct] = useState<Product | null>(null);
  const [adProduct, setAdProduct] = useState<Product | null>(null);
  const [detailProductId, setDetailProductId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
        category,
        sort,
      });
      if (search.trim()) params.set('q', search.trim());

      const res = await apiFetch<{
        success: boolean;
        products: Product[];
        countsByCategory: Record<string, number>;
        pagination: { page: number; totalPages: number };
      }>(`/products?${params.toString()}`);

      setProducts(res.products);
      setCounts(res.countsByCategory || {});
      setTotalPages(res.pagination.totalPages || 1);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [page, category, sort, search]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.products.confirmDelete)) return;
    try {
      await apiFetch(`/products/${id}`, { method: 'DELETE' });
      loadProducts();
    } catch {
      // ignore
    }
  };

  const totalAll = Object.values(counts).reduce((a, b) => a + b, 0);
  const categoryKeys = ['all', ...Object.keys(CATEGORY_PRESETS)];

  return (
    <DashboardShell>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-[#F3F4F6] tracking-tight">
              {t.products.title}
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-0.5">{t.products.subtitle}</p>
          </div>
          {!isSupplierOnly && (
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setFormOpen(true);
              }}
              className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              {t.products.addProduct}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categoryKeys.map((key) => {
            const active = category === key;
            const count = key === 'all' ? totalAll : counts[key] || 0;
            const label = (t.categories as Record<string, string>)[key] || key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setCategory(key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#1C202E] border-indigo-500/60 text-[#F3F4F6]'
                    : 'bg-[#151822] border-[#1E2230] text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                <span>{label}</span>
                <span className="text-[10px] font-num px-1.5 py-0.2 rounded bg-[#0E1017] text-[#6B7280]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#6B7280] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.products.searchPlaceholder}
              className="w-full h-9 rounded-md border border-[#252A3B] bg-[#151822] ps-9 pe-3 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-[#252A3B] bg-[#151822] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
          >
            <option value="newest">{t.products.sortNewest}</option>
            <option value="price_asc">{t.products.sortPriceAsc}</option>
            <option value="price_desc">{t.products.sortPriceDesc}</option>
            {!isSupplierOnly && <option value="profit_desc">{t.products.sortProfitDesc}</option>}
          </select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-80 rounded-lg border border-[#1E2230] bg-[#151822] animate-pulse"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-lg border border-[#252A3B] bg-[#151822] py-16 text-center space-y-2">
            <Package className="w-8 h-8 text-[#374151] mx-auto" />
            <div className="text-xs text-[#9CA3AF]">{t.dashboard.noData}</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {products.map((product) => {
              const mainImg =
                product.images?.find((i) => i.isMain)?.url || product.images?.[0]?.url || null;
              const catName =
                (t.categories as Record<string, string>)[product.category] || product.category;

              return (
                <div
                  key={product._id}
                  className="rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden flex flex-col hover:border-[#343B52] transition-colors"
                >
                  <div
                    onClick={() => setDetailProductId(product._id)}
                    className="aspect-[4/3] bg-[#0E1017] border-b border-[#1E2230] relative overflow-hidden cursor-pointer flex items-center justify-center"
                  >
                    {mainImg ? (
                      <img
                        src={mainImg}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-8 h-8 text-[#2A3044]" />
                    )}
                    <span className="absolute top-2 start-2 px-2 py-0.5 rounded bg-black/75 border border-white/10 text-[10px] font-medium text-[#F3F4F6]">
                      {catName}
                    </span>
                    {!isSupplierOnly && (
                      <span className="absolute top-2 end-2 px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/40 text-[10px] font-num font-semibold text-indigo-300">
                        +{product.profitPercentage}%
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3
                          onClick={() => setDetailProductId(product._id)}
                          className="text-xs font-semibold text-[#F3F4F6] line-clamp-1 cursor-pointer hover:text-indigo-400"
                        >
                          {product.name}
                        </h3>
                        <span className="text-xs font-num font-semibold text-[#F3F4F6] shrink-0">
                          {product.price.toLocaleString()} {t.currency}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#9CA3AF]">
                        <span>
                          {t.products.stock}: <strong className="font-num text-[#F3F4F6]">{product.stock}</strong>
                        </span>
                        {isSupplierOnly ? (
                          <span className="text-indigo-400 font-num">
                            {(product.stats?.earned || 0).toLocaleString()} {t.currency}
                          </span>
                        ) : (
                          <span className="text-rose-400 font-num">
                            Ads: {(product.adSpend || 0).toLocaleString()} {t.currency}
                          </span>
                        )}
                      </div>

                      {product.barcode && (
                        <div className="text-[10px] font-mono text-indigo-400">
                          {product.barcode}
                        </div>
                      )}

                      {!isSupplierOnly && (product.supplier?.supplierInfo?.name || product.supplierName) && (
                        <div className="text-[11px] text-indigo-300/90 truncate">
                          {product.supplier?.supplierInfo?.name || product.supplier?.username || product.supplierName}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-[#6B7280] pt-0.5">
                        <span>
                          {t.products.soldCount}:{' '}
                          <span className="font-num text-indigo-400">
                            {product.stats?.deliveredUnits || 0}
                          </span>
                        </span>
                        <span>
                          {t.products.inDeliveryCount}:{' '}
                          <span className="font-num text-amber-400">
                            {product.stats?.inDeliveryUnits || 0}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#1E2230] flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSellProduct(product)}
                        className="flex-1 h-8 rounded bg-indigo-600 hover:bg-indigo-500 text-[11px] font-semibold text-white inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {t.sales.newOrder}
                      </button>
                      {!isSupplierOnly && (
                        <button
                          type="button"
                          onClick={() => setAdProduct(product)}
                          title={t.products.ads}
                          className="h-8 px-2.5 rounded border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-[11px] text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Megaphone className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDetailProductId(product._id)}
                        title={t.products.details}
                        className="h-8 px-2 rounded border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {!isSupplierOnly && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setFormOpen(true);
                            }}
                            title={t.products.editProduct}
                            className="h-8 px-2 rounded border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product._id)}
                            title={t.products.delete}
                            className="h-8 px-2 rounded border border-[#252A3B] bg-[#1C202E] hover:bg-rose-500/15 text-[#9CA3AF] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-3 rounded-md border border-[#252A3B] bg-[#151822] hover:bg-[#1C202E] disabled:opacity-40 text-xs text-[#F3F4F6] inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              {t.products.prev}
            </button>
            <span className="text-xs font-num text-[#9CA3AF] px-2">
              {t.products.pageOf} {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-3 rounded-md border border-[#252A3B] bg-[#151822] hover:bg-[#1C202E] disabled:opacity-40 text-xs text-[#F3F4F6] inline-flex items-center gap-1 cursor-pointer"
            >
              {t.products.next}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <ProductFormModal
        open={formOpen}
        editingProduct={editingProduct}
        defaultCategory={category}
        onClose={() => setFormOpen(false)}
        onSaved={loadProducts}
      />

      <CreateOrderModal
        open={Boolean(sellProduct)}
        initialProduct={sellProduct}
        onClose={() => setSellProduct(null)}
        onCreated={loadProducts}
      />

      <AdSpendModal
        product={adProduct}
        onClose={() => setAdProduct(null)}
        onUpdated={loadProducts}
      />

      <ProductDetailModal
        productId={detailProductId}
        onClose={() => setDetailProductId(null)}
      />
    </DashboardShell>
  );
}
