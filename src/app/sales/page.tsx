'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Truck,
  Layers,
} from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import { useApp } from '@/context/AppContext';
import { apiFetch, Sale } from '@/lib/api';

interface ProductBreakdownItem {
  _id: string;
  productName: string;
  category: string;
  totalUnits: number;
  deliveredUnits: number;
  inDeliveryUnits: number;
  realizedRevenue: number;
  realizedProfit: number;
  inDeliveryRevenue: number;
  inDeliveryProfit: number;
  variants: {
    size: string;
    color: string;
    status: 'in_delivery' | 'delivered';
    quantity: number;
  }[];
}

export default function SalesPage() {
  const { t } = useApp();
  const [tab, setTab] = useState<'orders' | 'breakdown'>('orders');
  const [sales, setSales] = useState<Sale[]>([]);
  const [breakdown, setBreakdown] = useState<ProductBreakdownItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('q', search.trim());

      const res = await apiFetch<{
        success: boolean;
        sales: Sale[];
        pagination: { totalPages: number };
      }>(`/sales?${params.toString()}`);

      setSales(res.sales);
      setTotalPages(res.pagination.totalPages || 1);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  const loadBreakdown = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; breakdown: ProductBreakdownItem[] }>(
        '/sales/breakdown'
      );
      setBreakdown(res.breakdown || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'orders') loadOrders();
    else loadBreakdown();
  }, [tab, loadOrders, loadBreakdown]);

  const handleStatusChange = async (saleId: string, status: 'delivered' | 'cancelled') => {
    try {
      await apiFetch(`/sales/${saleId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadOrders();
    } catch {
      // ignore
    }
  };

  const fmt = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t.currency}`;
  const catLabel = (key: string) => (t.categories as Record<string, string>)[key] || key;

  return (
    <DashboardShell>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-[#F3F4F6] tracking-tight">
              {t.sales.title}
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-0.5">{t.sales.subtitle}</p>
          </div>

          <div className="inline-flex rounded-md border border-[#252A3B] bg-[#151822] p-0.5">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-3 py-1.5 rounded text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'orders' ? 'bg-indigo-600 text-white' : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              {t.sales.tabOrders}
            </button>
            <button
              type="button"
              onClick={() => setTab('breakdown')}
              className={`px-3 py-1.5 rounded text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'breakdown' ? 'bg-indigo-600 text-white' : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              {t.sales.tabBreakdown}
            </button>
          </div>
        </div>

        {tab === 'orders' ? (
          <>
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
                  placeholder={t.sales.searchPlaceholder}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#151822] ps-9 pe-3 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border border-[#252A3B] bg-[#151822] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              >
                <option value="">{t.sales.allStatuses}</option>
                <option value="in_delivery">{t.sales.in_delivery}</option>
                <option value="delivered">{t.sales.delivered}</option>
                <option value="cancelled">{t.sales.cancelled}</option>
              </select>
            </div>

            <div className="rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#1E2230] text-[#6B7280] bg-[#11141D]">
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.product}</th>
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.variant}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.qty}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.total}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.commission}</th>
                      <th className="text-center font-medium px-4 py-2.5">{t.sales.status}</th>
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.soldBy}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C202E]">
                    {loading ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-10 text-center text-[#6B7280]">
                          ...
                        </td>
                      </tr>
                    ) : sales.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-10 text-center text-[#6B7280]">
                          {t.dashboard.noData}
                        </td>
                      </tr>
                    ) : (
                      sales.map((s) => (
                        <tr key={s._id} className="hover:bg-[#191D29]">
                          <td className="px-4 py-2.5">
                            <div className="font-medium text-[#F3F4F6]">{s.productName}</div>
                            <div className="text-[11px] text-[#6B7280]">
                              {catLabel(s.category)}
                              {s.ecotrackTrackingId ? (
                                <span className="ms-2 font-mono text-indigo-400">#{s.ecotrackTrackingId}</span>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-[#9CA3AF]">
                            {s.size} / {s.color}
                          </td>
                          <td className="px-4 py-2.5 text-end font-num">{s.quantity}</td>
                          <td className="px-4 py-2.5 text-end font-num">{fmt(s.totalAmount)}</td>
                          <td className="px-4 py-2.5 text-end font-num text-indigo-400">
                            {fmt(s.commissionAmount)}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium border ${
                                s.status === 'delivered'
                                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                                  : s.status === 'in_delivery'
                                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                                  : 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                              }`}
                            >
                              {t.sales[s.status]}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-[#9CA3AF]">
                            {s.soldBy?.username || '-'}
                          </td>
                          <td className="px-4 py-2.5 text-end">
                            {s.status === 'in_delivery' && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(s._id, 'delivered')}
                                  className="px-2 py-1 rounded bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/30 text-[11px] text-indigo-300 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  {t.sales.markDelivered}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(s._id, 'cancelled')}
                                  className="px-2 py-1 rounded bg-rose-600/15 hover:bg-rose-600/30 border border-rose-500/25 text-[11px] text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <XCircle className="w-3 h-3" />
                                  {t.sales.markCancelled}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-3 rounded-md border border-[#252A3B] bg-[#151822] hover:bg-[#1C202E] disabled:opacity-40 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  {t.products.prev}
                </button>
                <span className="text-xs font-num text-[#9CA3AF] px-2">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 px-3 rounded-md border border-[#252A3B] bg-[#151822] hover:bg-[#1C202E] disabled:opacity-40 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  {t.products.next}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-3">
            {loading ? (
              <div className="h-40 rounded-lg border border-[#1E2230] bg-[#151822] animate-pulse" />
            ) : breakdown.length === 0 ? (
              <div className="rounded-lg border border-[#252A3B] bg-[#151822] py-12 text-center text-xs text-[#6B7280]">
                {t.dashboard.noData}
              </div>
            ) : (
              breakdown.map((item) => (
                <div
                  key={item._id}
                  className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#F3F4F6]">{item.productName}</h3>
                      <span className="text-[11px] text-[#6B7280]">{catLabel(item.category)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span className="text-[#9CA3AF]">
                        {t.sales.totalUnitsSold}:{' '}
                        <strong className="font-num text-[#F3F4F6]">{item.totalUnits}</strong>
                      </span>
                      <span className="text-indigo-400 font-num">
                        {t.sales.delivered}: {item.deliveredUnits} ({fmt(item.realizedProfit)})
                      </span>
                      <span className="text-amber-400 font-num">
                        {t.sales.in_delivery}: {item.inDeliveryUnits} ({fmt(item.inDeliveryProfit)})
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#1E2230]">
                    <div className="text-[11px] text-[#9CA3AF] mb-2">{t.sales.variantsSold}:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {item.variants.map((v, idx) => (
                        <span
                          key={idx}
                          className={`px-2.5 py-1 rounded border text-xs inline-flex items-center gap-1.5 ${
                            v.status === 'delivered'
                              ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300'
                              : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                          }`}
                        >
                          <span>
                            {v.size} / {v.color}
                          </span>
                          <span className="font-num font-semibold">×{v.quantity}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
