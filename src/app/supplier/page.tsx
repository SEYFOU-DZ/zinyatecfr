'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Package,
  Boxes,
  TrendingUp,
  Clock,
  Wallet,
  Plus,
  KeyRound,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import CreateOrderModal from '@/components/orders/CreateOrderModal';
import { useApp } from '@/context/AppContext';
import { apiFetch, Sale, OrderStatus } from '@/lib/api';

interface SupplierSummary {
  apiKeyPrefix?: string | null;
  kpis: {
    totalProducts: number;
    totalStock: number;
    totalSoldUnits: number;
    totalPendingAdminUnits: number;
    totalPendingUnits: number;
    totalInDeliveryUnits: number;
    totalEarned: number;
  };
  products: {
    _id: string;
    name: string;
    barcode?: string | null;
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
  recentOrders: Sale[];
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending_admin: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  awaiting_delivery: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  in_delivery: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  delivered: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  cancelled: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
};

export default function SupplierPortalPage() {
  const { t } = useApp();
  const [data, setData] = useState<SupplierSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [orderOpen, setOrderOpen] = useState(false);

  const [freshApiKey, setFreshApiKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [regenLoading, setRegenLoading] = useState(false);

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

  const handleRegenerateKey = async () => {
    setRegenLoading(true);
    setCopiedKey(false);
    try {
      const res = await apiFetch<{ success: boolean; apiKey: string; apiKeyPrefix: string }>(
        '/suppliers/me/api-key',
        { method: 'POST' }
      );
      setFreshApiKey(res.apiKey);
      setData((prev) => (prev ? { ...prev, apiKeyPrefix: res.apiKeyPrefix } : prev));
    } catch {
      // ignore
    } finally {
      setRegenLoading(false);
    }
  };

  const copyText = async (txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      // ignore
    }
  };

  const fmt = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t.currency}`;
  const catLabel = (key: string) => (t.categories as Record<string, string>)[key] || key;
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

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
              href="/sales"
              className="h-9 px-3 rounded-md border border-[#252A3B] bg-[#151822] hover:bg-[#1C202E] text-xs font-medium text-[#F3F4F6] inline-flex items-center gap-1.5 transition-colors"
            >
              <Package className="w-3.5 h-3.5 text-indigo-400" />
              {t.nav.sales}
            </Link>
            <button
              type="button"
              onClick={() => setOrderOpen(true)}
              className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.sales.newOrder}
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

            <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-indigo-400" />
                  <h2 className="text-xs font-semibold text-[#F3F4F6]">{t.sales.apiKeyTitle}</h2>
                </div>
                <button
                  type="button"
                  disabled={regenLoading}
                  onClick={handleRegenerateKey}
                  className="h-8 px-3 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] disabled:opacity-50 text-xs text-[#F3F4F6] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${regenLoading ? 'animate-spin' : ''}`} />
                  {t.sales.regenerateKey}
                </button>
              </div>

              {freshApiKey ? (
                <div className="space-y-1.5">
                  <div className="text-[11px] text-amber-300">{t.sales.keyOnceWarning}</div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-[#0E1017] border border-indigo-500/40 px-3 py-2 text-xs font-mono text-indigo-300 break-all">
                      {freshApiKey}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyText(freshApiKey)}
                      className="h-9 px-3 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs font-mono text-[#9CA3AF]">
                  {data.apiKeyPrefix || '—'}
                </div>
              )}

              <div className="rounded bg-[#0E1017] border border-[#1E2230] p-2.5 text-[11px] font-mono text-[#9CA3AF] overflow-x-auto">
                POST {apiBase}/v1/external/orders  ·  Header: X-API-Key: zyn_sup_...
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
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.barcodeLabel}</th>
                      <th className="text-start font-medium px-4 py-2.5">{t.products.category}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.products.price}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.suppliers.remainingStock}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.suppliers.soldUnits}</th>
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
                            <td className="px-4 py-2.5 font-mono text-[11px] text-indigo-400">
                              {p.barcode || '—'}
                            </td>
                            <td className="px-4 py-2.5 text-[#9CA3AF]">{catLabel(p.category)}</td>
                            <td className="px-4 py-2.5 text-end font-num">{fmt(p.price)}</td>
                            <td className="px-4 py-2.5 text-end font-num">{p.stock}</td>
                            <td className="px-4 py-2.5 text-end font-num text-indigo-400">
                              {p.stats.soldUnits}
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

            <div className="rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1E2230] flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  {t.dashboard.recentSales}
                </h2>
                <Link href="/sales" className="text-[11px] text-indigo-400 hover:underline">
                  {t.nav.sales}
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#1E2230] text-[#6B7280] bg-[#11141D]">
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.itemsLabel}</th>
                      <th className="text-start font-medium px-4 py-2.5">{t.products.customerName}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.qty}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.total}</th>
                      <th className="text-center font-medium px-4 py-2.5">{t.sales.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C202E]">
                    {(data.recentOrders || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-[#6B7280]">
                          {t.dashboard.noData}
                        </td>
                      </tr>
                    ) : (
                      data.recentOrders.map((o) => (
                        <tr key={o._id} className="hover:bg-[#191D29]">
                          <td className="px-4 py-2.5 font-medium text-[#F3F4F6]">{o.productName}</td>
                          <td className="px-4 py-2.5 text-[#9CA3AF]">{o.customerInfo?.name || '—'}</td>
                          <td className="px-4 py-2.5 text-end font-num">{o.quantity}</td>
                          <td className="px-4 py-2.5 text-end font-num">{fmt(o.totalAmount)}</td>
                          <td className="px-4 py-2.5 text-center">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium border ${
                                STATUS_BADGE[o.status] || STATUS_BADGE.in_delivery
                              }`}
                            >
                              {t.sales[o.status] || o.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      <CreateOrderModal
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        onCreated={loadSummary}
      />
    </DashboardShell>
  );
}
