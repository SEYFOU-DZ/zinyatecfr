'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Truck,
  Layers,
  Plus,
  RefreshCw,
  Send,
} from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import CreateOrderModal from '@/components/orders/CreateOrderModal';
import { useApp } from '@/context/AppContext';
import { apiFetch, Sale, OrderStatus } from '@/lib/api';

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
    status: OrderStatus;
    quantity: number;
  }[];
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending_admin: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  awaiting_delivery: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  in_delivery: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  delivered: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  cancelled: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
};

export default function SalesPage() {
  const { user, t } = useApp();
  const isSupplierOnly = Boolean(user?.isSupplier && !user?.isAdmin && !user?.isModerator);

  const [tab, setTab] = useState<'orders' | 'breakdown'>('orders');
  const [sales, setSales] = useState<Sale[]>([]);
  const [breakdown, setBreakdown] = useState<ProductBreakdownItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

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

      setSales(res.sales || []);
      setTotalPages(res.pagination.totalPages || 1);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  const loadBreakdown = useCallback(async () => {
    if (isSupplierOnly) return;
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
  }, [isSupplierOnly]);

  useEffect(() => {
    if (tab === 'orders') {
      if (!isSupplierOnly) {
        apiFetch('/sales/ecotrack/sync', { method: 'POST' })
          .catch(() => {})
          .finally(() => loadOrders());
      } else {
        loadOrders();
      }
    } else {
      loadBreakdown();
    }
  }, [tab, loadOrders, loadBreakdown, isSupplierOnly]);

  const handleConfirm = async (saleId: string) => {
    setActionId(saleId);
    try {
      await apiFetch(`/sales/${saleId}/confirm`, { method: 'PATCH' });
      loadOrders();
    } catch {
      // ignore
    } finally {
      setActionId(null);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await apiFetch('/sales/ecotrack/sync', { method: 'POST' });
      loadOrders();
    } catch {
      // ignore
    } finally {
      setSyncing(false);
    }
  };

  const fmt = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t.currency}`;
  const catLabel = (key: string) => (t.categories as Record<string, string>)[key] || key;
  const sourceLabel = (src?: string) => {
    if (src === 'api') return t.sales.sourceApi;
    if (src === 'supplier') return t.sales.sourceSupplier;
    return t.sales.sourceAdmin;
  };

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

          <div className="flex flex-wrap items-center gap-2">
            {!isSupplierOnly && (
              <button
                type="button"
                disabled={syncing}
                onClick={handleSync}
                className="h-9 px-3 rounded-md border border-[#252A3B] bg-[#151822] hover:bg-[#1C202E] disabled:opacity-50 text-xs font-medium text-[#F3F4F6] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${syncing ? 'animate-spin' : ''}`} />
                {t.sales.syncEcotrack}
              </button>
            )}
            <button
              type="button"
              onClick={() => setOrderModalOpen(true)}
              className="h-9 px-3.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.sales.newOrder}
            </button>

            {!isSupplierOnly && (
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
            )}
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
                <option value="pending_admin">{t.sales.pending_admin}</option>
                <option value="awaiting_delivery">{t.sales.awaiting_delivery}</option>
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
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.itemsLabel}</th>
                      <th className="text-start font-medium px-4 py-2.5">{t.products.customerName}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.qty}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.total}</th>
                      {!isSupplierOnly && (
                        <th className="text-end font-medium px-4 py-2.5">{t.sales.commission}</th>
                      )}
                      <th className="text-center font-medium px-4 py-2.5">{t.sales.status}</th>
                      {!isSupplierOnly && (
                        <th className="text-end font-medium px-4 py-2.5">{t.sales.actions}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C202E]">
                    {loading ? (
                      <tr>
                        <td colSpan={isSupplierOnly ? 5 : 7} className="px-4 py-10 text-center text-[#6B7280]">
                          ...
                        </td>
                      </tr>
                    ) : sales.length === 0 ? (
                      <tr>
                        <td colSpan={isSupplierOnly ? 5 : 7} className="px-4 py-10 text-center text-[#6B7280]">
                          {t.dashboard.noData}
                        </td>
                      </tr>
                    ) : (
                      sales.map((s) => {
                        const orderItems = s.items && s.items.length > 0 ? s.items : null;
                        return (
                          <tr key={s._id} className="hover:bg-[#191D29] align-top">
                            <td className="px-4 py-2.5 space-y-1">
                              {orderItems ? (
                                orderItems.map((it, idx) => (
                                  <div key={idx} className="text-[#F3F4F6]">
                                    <span className="font-medium">{it.productName}</span>{' '}
                                    <span className="text-[#9CA3AF]">({it.size}/{it.color} ×{it.quantity})</span>
                                    {it.barcode && (
                                      <span className="ms-1.5 text-[10px] font-mono text-indigo-400">
                                        {it.barcode}
                                      </span>
                                    )}
                                  </div>
                                ))
                              ) : (
                                <div className="font-medium text-[#F3F4F6]">
                                  {s.productName}{' '}
                                  <span className="font-normal text-[#9CA3AF]">({s.size}/{s.color})</span>
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#6B7280]">
                                <span className="px-1.5 py-0.2 rounded bg-[#0E1017] border border-[#252A3B]">
                                  {sourceLabel(s.source)}
                                </span>
                                {!isSupplierOnly && s.supplier && (
                                  <span className="text-indigo-300">
                                    {s.supplier.supplierInfo?.name || s.supplier.username}
                                  </span>
                                )}
                                {s.batchId && (
                                  <span className="px-1.5 py-0.2 rounded bg-violet-500/10 border border-violet-500/25 text-violet-300 font-mono">
                                    {t.sales.splitBatch}: {s.batchId.slice(-4)}
                                  </span>
                                )}
                                {s.ecotrackTrackingId && (
                                  <span className="font-mono text-indigo-400">#{s.ecotrackTrackingId}</span>
                                )}
                              </div>
                            </td>

                            <td className="px-4 py-2.5 text-[#9CA3AF]">
                              <div className="text-[#F3F4F6] font-medium">{s.customerInfo?.name || '-'}</div>
                              <div className="text-[11px] font-num">{s.customerInfo?.phone || ''}</div>
                              <div className="text-[10px] text-[#6B7280]">
                                {s.customerInfo?.wilaya || ''} {s.customerInfo?.commune ? `/ ${s.customerInfo.commune}` : ''}
                              </div>
                            </td>

                            <td className="px-4 py-2.5 text-end font-num">{s.quantity}</td>
                            <td className="px-4 py-2.5 text-end font-num">{fmt(s.totalAmount)}</td>

                            {!isSupplierOnly && (
                              <td className="px-4 py-2.5 text-end font-num text-indigo-400">
                                {fmt(s.commissionAmount || 0)}
                              </td>
                            )}

                            <td className="px-4 py-2.5 text-center">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium border ${
                                  STATUS_BADGE[s.status] || STATUS_BADGE.in_delivery
                                }`}
                              >
                                {t.sales[s.status] || s.status}
                              </span>
                              {s.ecotrackStatus && (
                                <div className="text-[10px] font-mono text-[#6B7280] mt-1">
                                  {s.ecotrackStatus}
                                </div>
                              )}
                            </td>

                            {!isSupplierOnly && (
                              <td className="px-4 py-2.5 text-end">
                                {s.status === 'pending_admin' ? (
                                  <button
                                    type="button"
                                    disabled={actionId === s._id}
                                    onClick={() => handleConfirm(s._id)}
                                    className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-[11px] font-medium text-white inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Send className="w-3 h-3" />
                                    {t.sales.confirmOrder}
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-[#6B7280]">—</span>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })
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
                            STATUS_BADGE[v.status] || STATUS_BADGE.in_delivery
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

      <CreateOrderModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        onCreated={loadOrders}
      />
    </DashboardShell>
  );
}
