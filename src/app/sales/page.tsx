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
  Eye,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import CreateOrderModal from '@/components/orders/CreateOrderModal';
import OrderDetailModal from '@/components/orders/OrderDetailModal';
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
  const isAdmin = Boolean(user?.isAdmin);

  const [tab, setTab] = useState<'orders' | 'breakdown'>('orders');
  const [sales, setSales] = useState<Sale[]>([]);
  const [breakdown, setBreakdown] = useState<ProductBreakdownItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Sale | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Sale | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/sales/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      loadOrders();
    } catch {
      // ignore
    } finally {
      setDeleting(false);
    }
  };

  const fmt = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t.currency}`;
  const catLabel = (key: string) => (t.categories as Record<string, string>)[key] || key;
  const orderTotalDisplay = (s: Sale) =>
    isSupplierOnly ? s.totalAmount : s.grandTotal || s.totalAmount + (s.deliveryFee || 0);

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

            <div className="md:hidden space-y-2.5">
              {loading ? (
                <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-6 text-center text-xs text-[#6B7280]">
                  ...
                </div>
              ) : sales.length === 0 ? (
                <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-8 text-center text-xs text-[#6B7280]">
                  {t.dashboard.noData}
                </div>
              ) : (
                sales.map((s) => (
                  <div
                    key={s._id}
                    className="rounded-lg border border-[#252A3B] bg-[#151822] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#F3F4F6] truncate">
                          {s.productName}
                        </div>
                        <div className="text-xs text-[#9CA3AF] truncate mt-0.5">
                          {s.customerInfo?.name || '—'} · {s.customerInfo?.wilaya || ''}
                        </div>
                      </div>
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium border shrink-0 ${
                          STATUS_BADGE[s.status] || STATUS_BADGE.in_delivery
                        }`}
                      >
                        {t.sales[s.status] || s.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-[#1E2230]">
                      <span className="font-num font-semibold text-[#F3F4F6]">
                        {fmt(orderTotalDisplay(s))}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {!isSupplierOnly && s.status === 'pending_admin' && (
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(s)}
                            className="h-8 px-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            {t.sales.confirmOrder}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(s)}
                          className="h-8 px-2.5 rounded border border-[#252A3B] bg-[#1C202E] text-xs text-[#F3F4F6] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(s)}
                            className="h-8 px-2.5 rounded border border-rose-500/25 bg-rose-600/15 text-xs text-rose-300 inline-flex items-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="hidden md:block rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#1E2230] text-[#6B7280] bg-[#11141D]">
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.product}</th>
                      <th className="text-start font-medium px-4 py-2.5">{t.products.customerName}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.qty}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.total}</th>
                      <th className="text-center font-medium px-4 py-2.5">{t.sales.status}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C202E]">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-[#6B7280]">
                          ...
                        </td>
                      </tr>
                    ) : sales.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-[#6B7280]">
                          {t.dashboard.noData}
                        </td>
                      </tr>
                    ) : (
                      sales.map((s) => (
                        <tr key={s._id} className="hover:bg-[#191D29]">
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#F3F4F6]">{s.productName}</div>
                            {s.ecotrackTrackingId && (
                              <div className="text-[10px] font-mono text-indigo-400 mt-0.5">
                                #{s.ecotrackTrackingId}
                              </div>
                            )}
                          </td>

                          <td className="px-4 py-3 text-[#9CA3AF]">
                            <div className="text-[#F3F4F6]">{s.customerInfo?.name || '—'}</div>
                            <div className="text-[11px] text-[#6B7280]">
                              {s.customerInfo?.wilaya || ''}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-end font-num">{s.quantity}</td>

                          <td className="px-4 py-3 text-end font-num font-medium text-[#F3F4F6]">
                            {fmt(orderTotalDisplay(s))}
                          </td>

                          <td className="px-4 py-3 text-center">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium border ${
                                STATUS_BADGE[s.status] || STATUS_BADGE.in_delivery
                              }`}
                            >
                              {t.sales[s.status] || s.status}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-end">
                            <div className="inline-flex items-center gap-1.5">
                              {!isSupplierOnly && s.status === 'pending_admin' && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrder(s)}
                                  className="h-8 px-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-[11px] font-medium text-white inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Send className="w-3 h-3" />
                                  {t.sales.confirmOrder}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(s)}
                                title={t.sales.viewDetails}
                                className="h-8 px-2.5 rounded border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(s)}
                                  title={t.sales.deleteOrder}
                                  className="h-8 px-2.5 rounded border border-rose-500/25 bg-rose-600/15 hover:bg-rose-600/30 text-rose-300 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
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

      <OrderDetailModal
        sale={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onConfirmed={loadOrders}
      />

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-lg border border-rose-500/30 bg-[#151822] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-md bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#F3F4F6]">{t.sales.deleteOrder}</h3>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">
                  {t.sales.deleteOrderWarning}
                </p>
              </div>
            </div>

            <div className="rounded-md border border-[#1E2230] bg-[#0E1017] px-3 py-2 text-xs">
              <div className="font-medium text-[#F3F4F6]">{deleteTarget.productName}</div>
              <div className="text-[11px] text-[#6B7280] mt-0.5">
                {deleteTarget.customerInfo?.name || '—'} · {fmt(orderTotalDisplay(deleteTarget))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="h-9 px-4 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-xs font-medium text-[#9CA3AF] cursor-pointer"
              >
                {t.products.cancel}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="h-9 px-4 rounded-md bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
              >
                {deleting ? '...' : t.sales.confirmDeleteBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
