'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiFetch, Product } from '@/lib/api';
import { ECOTRACK_WILAYAS, WilayaOption } from '@/lib/wilayas';

interface CommuneOption {
  nom: string;
  wilaya_id: number;
  has_stop_desk?: number;
}

interface SellProductModalProps {
  product: Product | null;
  onClose: () => void;
  onSold: () => void;
}

export default function SellProductModal({ product, onClose, onSold }: SellProductModalProps) {
  const { t } = useApp();
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [wilayas, setWilayas] = useState<WilayaOption[]>(ECOTRACK_WILAYAS);
  const [communes, setCommunes] = useState<CommuneOption[]>([]);
  const [wilayaId, setWilayaId] = useState<string>('');
  const [commune, setCommune] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [stopDesk, setStopDesk] = useState(false);
  const [loadingCommunes, setLoadingCommunes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!product) return;
    setSize(product.sizes?.[0] || 'Standard');
    setColor(product.colors?.[0]?.name || 'Default');
    setQuantity(1);
    setCustomerName('');
    setCustomerPhone('');
    setWilayaId('');
    setCommune('');
    setCommunes([]);
    setCustomerAddress('');
    setStopDesk(false);
    setError('');

    apiFetch<{ success: boolean; wilayas: WilayaOption[] }>('/sales/ecotrack/wilayas')
      .then((res) => {
        if (res.wilayas && res.wilayas.length > 0) {
          setWilayas(res.wilayas);
        }
      })
      .catch(() => {});
  }, [product]);

  useEffect(() => {
    if (!wilayaId) {
      setCommunes([]);
      setCommune('');
      return;
    }
    setLoadingCommunes(true);
    setCommune('');
    setStopDesk(false);
    apiFetch<{ success: boolean; communes: CommuneOption[] }>(
      `/sales/ecotrack/communes?wilayaId=${wilayaId}`
    )
      .then((res) => {
        const list = res.communes || [];
        setCommunes(list);
        if (list.length > 0) {
          setCommune(list[0].nom);
        }
      })
      .catch(() => setCommunes([]))
      .finally(() => setLoadingCommunes(false));
  }, [wilayaId]);

  if (!product) return null;

  const selectedWilaya = wilayas.find((w) => String(w.wilaya_id) === wilayaId);
  const selectedCommune = communes.find((c) => c.nom === commune);
  const canStopDesk = selectedCommune ? selectedCommune.has_stop_desk === 1 : true;

  const totalOrderValue = product.price * quantity;
  const expectedCommission = (totalOrderValue * product.profitPercentage) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/sales', {
        method: 'POST',
        body: JSON.stringify({
          productId: product._id,
          size: size.trim() || 'Standard',
          color: color.trim() || 'Default',
          quantity,
          customerInfo: {
            name: customerName.trim(),
            phone: customerPhone.trim(),
            wilayaId: Number(wilayaId),
            wilaya: selectedWilaya?.wilaya_name || wilayaId,
            commune: commune.trim(),
            address: customerAddress.trim(),
            stopDesk: canStopDesk ? stopDesk : false,
          },
        }),
      });
      onSold();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to record sale');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-lg max-h-[92vh] rounded-lg border border-[#252A3B] bg-[#151822] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2230] flex items-center justify-between shrink-0">
          <h2 className="text-sm font-semibold text-[#F3F4F6]">{t.products.sellModalTitle}</h2>
          <button type="button" onClick={onClose} className="p-1 text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="rounded-md border border-[#1E2230] bg-[#0E1017] p-3 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-[#F3F4F6]">{product.name}</div>
              <div className="text-[11px] text-[#9CA3AF] mt-0.5 font-num">
                {product.price.toLocaleString()} {t.currency} · {product.profitPercentage}%
              </div>
            </div>
            <div className="text-xs font-num text-[#9CA3AF]">
              {t.products.stock}: {product.stock}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.selectSize} *</label>
            {product.sizes && product.sizes.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`px-3 py-1 rounded text-xs font-medium border cursor-pointer ${
                      size === s
                        ? 'bg-indigo-500/15 border-indigo-500/60 text-indigo-300'
                        : 'bg-[#0E1017] border-[#252A3B] text-[#9CA3AF]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : (
              <input
                type="text"
                required
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.selectColor} *</label>
            {product.colors && product.colors.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColor(c.name)}
                    className={`px-3 py-1 rounded text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer ${
                      color === c.name
                        ? 'bg-[#1C202E] border-indigo-500/60 text-[#F3F4F6]'
                        : 'bg-[#0E1017] border-[#252A3B] text-[#9CA3AF]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                ))}
              </div>
            ) : (
              <input
                type="text"
                required
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.quantity} *</label>
              <input
                type="number"
                required
                min={1}
                max={product.stock > 0 ? product.stock : 1000}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs font-num text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.customerName} *</label>
              <input
                type="text"
                required
                minLength={2}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.customerPhone} *</label>
              <input
                type="tel"
                required
                minLength={8}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0550123456"
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs font-num text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.customerWilaya} *</label>
              <select
                required
                value={wilayaId}
                onChange={(e) => setWilayaId(e.target.value)}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              >
                <option value="">{t.products.selectWilaya}</option>
                {wilayas.map((w) => (
                  <option key={w.wilaya_id} value={w.wilaya_id}>
                    {w.wilaya_id} - {w.wilaya_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.customerCommune} *</label>
              {communes.length > 0 ? (
                <select
                  required
                  disabled={loadingCommunes}
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                >
                  <option value="">{t.products.selectCommune}</option>
                  {communes.map((c) => (
                    <option key={c.nom} value={c.nom}>
                      {c.nom}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  placeholder={loadingCommunes ? '...' : t.products.selectCommune}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
                />
              )}
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.customerAddress} *</label>
              <input
                type="text"
                required
                minLength={3}
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <label className={`flex items-center gap-2 text-xs ${canStopDesk ? 'text-[#9CA3AF] cursor-pointer' : 'text-[#6B7280] opacity-50 cursor-not-allowed'}`}>
            <input
              type="checkbox"
              disabled={!canStopDesk}
              checked={canStopDesk && stopDesk}
              onChange={(e) => setStopDesk(e.target.checked)}
              className="rounded border-[#252A3B] bg-[#0E1017] text-indigo-600 focus:ring-indigo-500"
            />
            <span>{t.products.stopDesk}</span>
          </label>

          <div className="rounded-md border border-[#1E2230] bg-[#11141D] p-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#9CA3AF]">{t.products.totalOrderValue}</span>
              <span className="font-num font-medium text-[#F3F4F6]">
                {totalOrderValue.toLocaleString()} {t.currency}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9CA3AF]">{t.products.expectedCommission}</span>
              <span className="font-num font-semibold text-amber-400">
                {expectedCommission.toLocaleString()} {t.currency}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-xs font-medium text-[#9CA3AF] cursor-pointer"
            >
              {t.products.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
            >
              {submitting ? '...' : t.products.confirmSell}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
