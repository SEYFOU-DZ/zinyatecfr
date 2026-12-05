'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Package, Boxes, TrendingUp, Clock, Wallet, Plus } from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import ProductFormModal from '@/components/products/ProductFormModal';
import { useApp } from '@/context/AppContext';
import { apiFetch, Product } from '@/lib/api';

interface SupplierSummary {
  kpis: {
    totalProducts: number;
    totalStock: number;
    totalSoldUnits: number;
    totalPendingUnits: number;
    totalEarned: number;
  };
  products: {
    _id: string;
    name: string;
    category: string;
    price: number;
    stock: number;
    images?: { url: string; isMain?: boolean }[];
    stats: {
      soldUnits: number;
      pendingUnits: number;
      earned: number;
    };
  }[];
}

export default function SupplierPortalPage() {
  const { t } = useApp();
  const [data, setData] = useState<SupplierSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean } & SupplierSummary>('/suppliers/me/summary');
      setData(res);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const fmt = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t.currency}`;
  const catLabel = (key: string) => (t.categories as Record<string, string>)[key] || key;

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-[#F3F4F6] tracking-tight">
              {t.suppliers.portalTitle}
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-0.5">{t.suppliers.portalSubtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/products"
              className="h-9 px-3 rounded-md border border-[#252A3B] bg-[#151822] hover:bg-[#1C202E] text-xs font-medium text-[#F3F4F6] inline-flex items-center gap-1.5 transition-colors"
            >
              <Package className="w-3.5 h-3.5 text-indigo-400" />
              {t.suppliers.myProducts}
            </Link>
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.products.addProduct}
            </button>
          </div>
        </div>

        {loading || !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-lg border border-[#1E2230] bg-[#151822] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#9CA3AF]">{t.suppliers.totalEarned}</span>
                  <Wallet className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="text-xl font-semibold text-indigo-400 font-num">
                  {fmt(data.kpis.totalEarned)}
                </div>
              </div>

              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#9CA3AF]">{t.suppliers.soldUnits}</span>
                  <TrendingUp className="w-4 h-4 text-sky-400" />
                </div>
                <div className="text-xl font-semibold text-[#F3F4F6] font-num">
                  {data.kpis.totalSoldUnits}
                </div>
              </div>

              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#9CA3AF]">{t.suppliers.pendingUnits}</span>
                  <Clock className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-xl font-semibold text-amber-400 font-num">
                  {data.kpis.totalPendingUnits}
                </div>
              </div>

              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#9CA3AF]">{t.suppliers.remainingStock}</span>
                  <Boxes className="w-4 h-4 text-[#9CA3AF]" />
                </div>
                <div className="text-xl font-semibold text-[#F3F4F6] font-num">
                  {data.kpis.totalStock}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1E2230] flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  {t.suppliers.myProducts} ({data.kpis.totalProducts})
                </h2>
                <Link href="/products" className="text-[11px] text-indigo-400 hover:underline">
                  {t.nav.products}
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#1E2230] text-[#6B7280] bg-[#11141D]">
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.product}</th>
                      <th className="text-start font-medium px-4 py-2.5">{t.products.category}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.products.price}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.suppliers.remainingStock}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.suppliers.soldUnits}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.suppliers.pendingUnits}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.suppliers.totalEarned}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C202E]">
                    {data.products.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-[#6B7280]">
                          {t.dashboard.noData}
                        </td>
                      </tr>
                    ) : (
                      data.products.map((p) => {
                        const img = p.images?.find((i) => i.isMain)?.url || p.images?.[0]?.url;
                        return (
                          <tr key={p._id} className="hover:bg-[#191D29]">
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded bg-[#0E1017] border border-[#252A3B] overflow-hidden flex items-center justify-center shrink-0">
                                  {img ? (
                                    <img src={img} alt={p.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <Package className="w-3.5 h-3.5 text-[#6B7280]" />
                                  )}
                                </div>
                                <span className="font-medium text-[#F3F4F6]">{p.name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-[#9CA3AF]">{catLabel(p.category)}</td>
                            <td className="px-4 py-2.5 text-end font-num">{fmt(p.price)}</td>
                            <td className="px-4 py-2.5 text-end font-num">{p.stock}</td>
                            <td className="px-4 py-2.5 text-end font-num text-indigo-400">
                              {p.stats.soldUnits}
                            </td>
                            <td className="px-4 py-2.5 text-end font-num text-amber-400">
                              {p.stats.pendingUnits}
                            </td>
                            <td className="px-4 py-2.5 text-end font-num font-semibold text-[#F3F4F6]">
                              {fmt(p.stats.earned)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      <ProductFormModal
        open={formOpen}
        editingProduct={null as Product | null}
        defaultCategory="all"
        onClose={() => setFormOpen(false)}
        onSaved={loadSummary}
      />
    </DashboardShell>
  );
}
