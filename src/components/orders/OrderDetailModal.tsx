'use client';

import React, { useState, useEffect } from 'react';
import { X, Send, Phone, MapPin, Truck, Store } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiFetch, Sale, OrderStatus } from '@/lib/api';

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending_admin: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  awaiting_delivery: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  in_delivery: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  delivered: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  cancelled: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
};

interface OrderDetailModalProps {
  sale: Sale | null;
  onClose: () => void;
  onConfirmed: () => void;
}

export default function OrderDetailModal({
  sale,
  onClose,
  onConfirmed,
}: OrderDetailModalProps) {
  const { user, t } = useApp();
  const isSupplierOnly = Boolean(user?.isSupplier && !user?.isAdmin && !user?.isModerator);
  const [deliveryFee, setDeliveryFee] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sale) return;
    setDeliveryFee(sale.deliveryFee ? String(sale.deliveryFee) : '');
    setError('');
  }, [sale]);

  if (!sale) return null;

  const canConfirm = !isSupplierOnly && sale.status === 'pending_admin';
  const feeValue = canConfirm
    ? Math.max(0, Number(deliveryFee) || 0)
    : Number(sale.deliveryFee || 0);
  const grandTotal = isSupplierOnly
    ? sale.totalAmount
    : canConfirm
    ? Number((sale.totalAmount + feeValue).toFixed(2))
    : Number((sale.grandTotal || sale.totalAmount + feeValue).toFixed(2));

  const itemsList = sale.items && sale.items.length > 0 ? sale.items : null;
  const fmt = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t.currency}`;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deliveryFee === '' || Number(deliveryFee) < 0 || Number.isNaN(Number(deliveryFee))) {
      setError(t.sales.deliveryFee);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await apiFetch(`/sales/${sale._id}/confirm`, {
        method: 'PATCH',
        body: JSON.stringify({ deliveryFee: Number(deliveryFee) }),
      });
      onConfirmed();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to confirm order');
    } finally {
      setSubmitting(false);
    }
  };

  const supplierNames = (() => {
    if (sale.suppliers && sale.suppliers.length > 0) {
      return sale.suppliers.map((s) => s.supplierInfo?.name || s.username).join(', ');
    }
    if (sale.supplier) {
      return sale.supplier.supplierInfo?.name || sale.supplier.username;
    }
    return null;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-xl max-h-[92vh] rounded-lg border border-[#252A3B] bg-[#151822] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2230] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm font-semibold text-[#F3F4F6] truncate">
              {t.sales.orderDetailsTitle}
            </h2>
            <span
              className={`inline-flex px-2 py-0.5 rounded text-[10px] font-medium border shrink-0 ${
                STATUS_BADGE[sale.status] || STATUS_BADGE.in_delivery
              }`}
            >
              {t.sales[sale.status] || sale.status}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-md border border-[#1E2230] bg-[#0E1017] p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#9CA3AF]">
                {t.products.customerName}
              </div>
              <div className="text-[#F3F4F6] font-medium">{sale.customerInfo?.name || '—'}</div>
              {sale.customerInfo?.phone && (
                <div className="flex items-center gap-1.5 text-[#9CA3AF] font-num">
                  <Phone className="w-3 h-3" />
                  <span>{sale.customerInfo.phone}</span>
                </div>
              )}
              <div className="flex items-start gap-1.5 text-[#9CA3AF]">
                <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                <span>
                  {sale.customerInfo?.wilaya || ''}
                  {sale.customerInfo?.commune ? ` / ${sale.customerInfo.commune}` : ''}
                  {sale.customerInfo?.address ? ` — ${sale.customerInfo.address}` : ''}
                </span>
              </div>
            </div>

            <div className="rounded-md border border-[#1E2230] bg-[#0E1017] p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#9CA3AF]">{t.sales.deliveryType}</div>
              <div className="flex items-center gap-1.5 text-[#F3F4F6]">
                <Truck className="w-3.5 h-3.5 text-indigo-400" />
                <span>
                  {sale.customerInfo?.stopDesk ? t.products.stopDesk : t.sales.homeDelivery}
                </span>
              </div>
              {!isSupplierOnly && supplierNames && (
                <div className="flex items-start gap-1.5 text-[#9CA3AF] pt-1">
                  <Store className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                  <span className="text-indigo-300">{supplierNames}</span>
                </div>
              )}
              {sale.ecotrackTrackingId && (
                <div className="text-[11px] font-mono text-indigo-400 pt-1">
                  #{sale.ecotrackTrackingId}
                  {sale.ecotrackStatus ? ` (${sale.ecotrackStatus})` : ''}
                </div>
              )}
              <div className="text-[11px] text-[#6B7280] font-num pt-0.5">
                {new Date(sale.createdAt).toLocaleString()}
              </div>
            </div>
          </div>

          <div className="rounded-md border border-[#1E2230] bg-[#0E1017] overflow-hidden">
            <div className="px-3.5 py-2 border-b border-[#1E2230] text-[11px] font-semibold text-[#9CA3AF]">
              {t.sales.itemsLabel}
            </div>
            <div className="divide-y divide-[#1C202E]">
              {itemsList ? (
                itemsList.map((it, idx) => {
                  const itemSupplier =
                    it.supplierName ||
                    (typeof it.supplier === 'object' && it.supplier
                      ? (it.supplier as { supplierInfo?: { name?: string }; username?: string })
                          .supplierInfo?.name ||
                        (it.supplier as { username?: string }).username
                      : '') ||
                    supplierNames ||
                    '';
                  return (
                    <div key={idx} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-[#F3F4F6] truncate">{it.productName}</div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6B7280] mt-0.5">
                          <span>{it.size} / {it.color}</span>
                          <span className="font-num">×{it.quantity}</span>
                          {it.barcode && (
                            <span className="font-mono text-indigo-400">{it.barcode}</span>
                          )}
                        </div>
                        {!isSupplierOnly && itemSupplier && (
                          <div className="text-[11px] text-indigo-300 mt-1 flex items-center gap-1">
                            <Store className="w-3 h-3 shrink-0" />
                            <span>{t.roles.supplier}: {itemSupplier}</span>
                          </div>
                        )}
                      </div>
                      <div className="font-num font-medium text-[#F3F4F6] shrink-0">
                        {fmt(it.lineTotal)}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-medium text-[#F3F4F6]">{sale.productName}</div>
                    <div className="text-[11px] text-[#6B7280]">
                      {sale.size} / {sale.color} · ×{sale.quantity}
                    </div>
                    {!isSupplierOnly && supplierNames && (
                      <div className="text-[11px] text-indigo-300 mt-1 flex items-center gap-1">
                        <Store className="w-3 h-3 shrink-0" />
                        <span>{t.roles.supplier}: {supplierNames}</span>
                      </div>
                    )}
                  </div>
                  <div className="font-num font-medium text-[#F3F4F6]">{fmt(sale.totalAmount)}</div>
                </div>
              )}
            </div>
          </div>

          {canConfirm && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#F3F4F6]">
                {t.sales.deliveryFee} ({t.currency}) *
              </label>
              <input
                type="number"
                required
                min={0}
                step="1"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                placeholder="500"
                className="w-full h-10 rounded-md border border-indigo-500/50 bg-[#0E1017] px-3 text-sm font-num text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-400"
              />
            </div>
          )}

          <div className="rounded-md border border-[#1E2230] bg-[#11141D] p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#9CA3AF]">{t.sales.subtotal}</span>
              <span className="font-num text-[#F3F4F6]">{fmt(sale.totalAmount)}</span>
            </div>
            {!isSupplierOnly ? (
              <>
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">{t.sales.deliveryFee}</span>
                  <span className="font-num text-[#9CA3AF]">{fmt(feeValue)}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#1E2230]">
                  <span className="text-[#F3F4F6] font-semibold">{t.sales.grandTotal}</span>
                  <span className="font-num font-semibold text-indigo-400 text-sm">
                    {fmt(grandTotal)}
                  </span>
                </div>
                {sale.commissionAmount !== undefined && (
                  <div className="flex justify-between pt-1">
                    <span className="text-[#9CA3AF]">{t.sales.commission}</span>
                    <span className="font-num text-amber-400">{fmt(sale.commissionAmount)}</span>
                  </div>
                )}
              </>
            ) : (
              sale.status === 'pending_admin' && (
                <div className="text-[11px] text-[#9CA3AF] pt-1 border-t border-[#1E2230]">
                  {t.sales.deliveryFeeNote}
                </div>
              )
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-xs font-medium text-[#9CA3AF] cursor-pointer"
            >
              {t.products.cancel}
            </button>
            {canConfirm && (
              <button
                type="submit"
                disabled={submitting}
                className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? '...' : t.sales.confirmOrder}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
