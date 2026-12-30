'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Barcode, Split } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiFetch, Product } from '@/lib/api';
import { ECOTRACK_WILAYAS, WilayaOption } from '@/lib/wilayas';

interface CommuneOption {
  nom: string;
  wilaya_id: number;
  has_stop_desk?: number;
}

interface DraftItem {
  product: Product;
  size: string;
  color: string;
  quantity: number;
}

interface CreateOrderModalProps {
  open: boolean;
  initialProduct?: Product | null;
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateOrderModal({
  open,
  initialProduct = null,
  onClose,
  onCreated,
}: CreateOrderModalProps) {
  const { user, t } = useApp();
  const isSupplierOnly = Boolean(user?.isSupplier && !user?.isAdmin && !user?.isModerator);

  const [catalog, setCatalog] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeError, setBarcodeError] = useState('');

  const [items, setItems] = useState<DraftItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [wilayas, setWilayas] = useState<WilayaOption[]>(ECOTRACK_WILAYAS);
  const [communes, setCommunes] = useState<CommuneOption[]>([]);
  const [wilayaId, setWilayaId] = useState('');
  const [commune, setCommune] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [stopDesk, setStopDesk] = useState(false);
  const [deliveryFee, setDeliveryFee] = useState('');
  const [loadingCommunes, setLoadingCommunes] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setBarcodeError('');
    setBarcodeInput('');
    setSelectedProductId('');
    setCustomerName('');
    setCustomerPhone('');
    setWilayaId('');
    setCommune('');
    setCommunes([]);
    setCustomerAddress('');
    setStopDesk(false);
    setDeliveryFee('');

    if (initialProduct) {
      setItems([
        {
          product: initialProduct,
          size: initialProduct.sizes?.[0] || 'Standard',
          color: initialProduct.colors?.[0]?.name || 'Default',
          quantity: 1,
        },
      ]);
    } else {
      setItems([]);
    }

    apiFetch<{ success: boolean; products: Product[] }>('/products?limit=50')
      .then((res) => setCatalog(res.products || []))
      .catch(() => {});

    apiFetch<{ success: boolean; wilayas: WilayaOption[] }>('/sales/ecotrack/wilayas')
      .then((res) => {
        if (res.wilayas && res.wilayas.length > 0) {
          setWilayas(res.wilayas);
        }
      })
      .catch(() => {});
  }, [open, initialProduct]);

  const availableCommunes = (() => {
    if (!stopDesk) return communes;
    const stopDeskOnly = communes.filter((c) => c.has_stop_desk === 1);
    return stopDeskOnly.length > 0 ? stopDeskOnly : communes;
  })();

  useEffect(() => {
    if (!stopDesk || availableCommunes.length === 0) return;
    if (!availableCommunes.some((c) => c.nom === commune)) {
      setCommune(availableCommunes[0].nom);
    }
  }, [stopDesk, availableCommunes, commune]);

  useEffect(() => {
    if (!wilayaId) {
      setCommunes([]);
      setCommune('');
      return;
    }
    setLoadingCommunes(true);
    setCommune('');
    apiFetch<{ success: boolean; communes: CommuneOption[] }>(
      `/sales/ecotrack/communes?wilayaId=${wilayaId}`
    )
      .then((res) => {
        const list = res.communes || [];
        setCommunes(list);
        if (list.length > 0) {
          const preferred = stopDesk
            ? list.find((c) => c.has_stop_desk === 1) || list[0]
            : list[0];
          setCommune(preferred.nom);
        }
      })
      .catch(() => setCommunes([]))
      .finally(() => setLoadingCommunes(false));
  }, [wilayaId]);

  if (!open) return null;

  const addProductToItems = (prod: Product) => {
    setItems((prev) => [
      ...prev,
      {
        product: prod,
        size: prod.sizes?.[0] || 'Standard',
        color: prod.colors?.[0]?.name || 'Default',
        quantity: 1,
      },
    ]);
  };

  const handleAddByDropdown = () => {
    const found = catalog.find((p) => p._id === selectedProductId);
    if (!found) return;
    addProductToItems(found);
    setSelectedProductId('');
  };

  const handleAddByBarcode = async () => {
    const code = barcodeInput.trim().toUpperCase();
    if (!code) return;
    setBarcodeError('');

    const localMatch = catalog.find((p) => (p.barcode || '').toUpperCase() === code);
    if (localMatch) {
      addProductToItems(localMatch);
      setBarcodeInput('');
      return;
    }

    try {
      const res = await apiFetch<{ success: boolean; product: Product }>(
        `/products/barcode/${encodeURIComponent(code)}`
      );
      if (res.product) {
        addProductToItems(res.product);
        setBarcodeInput('');
      }
    } catch (err: unknown) {
      setBarcodeError(err instanceof Error ? err.message : 'Barcode not found');
    }
  };

  const updateItem = (idx: number, patch: Partial<DraftItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const distinctSuppliers = new Set(
    items.map((i) => i.product.supplier?._id || 'platform')
  );
  const willSplit = !isSupplierOnly && distinctSuppliers.size > 1;

  const totalOrderValue = items.reduce((acc, it) => acc + it.product.price * it.quantity, 0);
  const parsedDeliveryFee = isSupplierOnly ? 0 : Math.max(0, Number(deliveryFee) || 0);
  const grandTotal = totalOrderValue + parsedDeliveryFee;
  const expectedCommission = items.reduce(
    (acc, it) => acc + (it.product.price * it.quantity * (it.product.profitPercentage || 0)) / 100,
    0
  );

  const selectedWilaya = wilayas.find((w) => String(w.wilaya_id) === wilayaId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      setError('Add at least one product to the order.');
      return;
    }
    if (!isSupplierOnly && (deliveryFee === '' || Number(deliveryFee) < 0 || Number.isNaN(Number(deliveryFee)))) {
      setError(t.sales.deliveryFee);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/sales', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((it) => ({
            productId: it.product._id,
            barcode: it.product.barcode || '',
            size: it.size.trim() || 'Standard',
            color: it.color.trim() || 'Default',
            quantity: it.quantity,
          })),
          ...(!isSupplierOnly ? { deliveryFee: Number(deliveryFee) } : {}),
          customerInfo: {
            name: customerName.trim(),
            phone: customerPhone.trim(),
            wilayaId: Number(wilayaId),
            wilaya: selectedWilaya?.wilaya_name || wilayaId,
            commune: commune.trim(),
            address: stopDesk ? '' : customerAddress.trim(),
            stopDesk,
          },
        }),
      });
      onCreated();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[92vh] rounded-lg border border-[#252A3B] bg-[#151822] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2230] flex items-center justify-between shrink-0">
          <h2 className="text-sm font-semibold text-[#F3F4F6]">{t.sales.newOrder}</h2>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Barcode className="w-3.5 h-3.5 text-[#6B7280] absolute top-1/2 -translate-y-1/2 start-2.5" />
                <input
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddByBarcode();
                    }
                  }}
                  placeholder={t.sales.scanBarcode}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] ps-8 pe-2.5 text-xs font-mono text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="button"
                onClick={handleAddByBarcode}
                className="h-9 px-3 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-xs text-[#F3F4F6] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex gap-1.5">
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="flex-1 h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-2.5 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              >
                <option value="">{t.sales.addItem}...</option>
                {catalog.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.stock}) {p.barcode ? `[${p.barcode}]` : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddByDropdown}
                className="h-9 px-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-xs text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {barcodeError && (
            <div className="text-[11px] text-rose-400">{barcodeError}</div>
          )}

          {willSplit && (
            <div className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-300 flex items-center gap-2">
              <Split className="w-4 h-4 shrink-0" />
              <span>{t.sales.unifiedOrderNotice}</span>
            </div>
          )}

          {items.length > 0 && (
            <div className="space-y-2">
              {items.map((it, idx) => (
                <div
                  key={`${it.product._id}-${idx}`}
                  className="rounded-md border border-[#1E2230] bg-[#0E1017] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F3F4F6] truncate">
                        {it.product.name}
                      </div>
                      <div className="text-[10px] text-[#6B7280] flex items-center gap-2 mt-0.5">
                        {it.product.barcode && (
                          <span className="font-mono text-indigo-400">{it.product.barcode}</span>
                        )}
                        {!isSupplierOnly && (it.product.supplier?.supplierInfo?.name || it.product.supplierName) && (
                          <span>
                            {it.product.supplier?.supplierInfo?.name || it.product.supplier?.username || it.product.supplierName}
                          </span>
                        )}
                        <span className="font-num">{t.products.stock}: {it.product.stock}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="p-1 text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] text-[#6B7280] mb-0.5">{t.products.selectSize}</label>
                      {it.product.sizes && it.product.sizes.length > 0 ? (
                        <select
                          value={it.size}
                          onChange={(e) => updateItem(idx, { size: e.target.value })}
                          className="w-full h-8 rounded border border-[#252A3B] bg-[#151822] px-2 text-xs text-[#F3F4F6]"
                        >
                          {it.product.sizes.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={it.size}
                          onChange={(e) => updateItem(idx, { size: e.target.value })}
                          className="w-full h-8 rounded border border-[#252A3B] bg-[#151822] px-2 text-xs text-[#F3F4F6]"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] text-[#6B7280] mb-0.5">{t.products.selectColor}</label>
                      {it.product.colors && it.product.colors.length > 0 ? (
                        <select
                          value={it.color}
                          onChange={(e) => updateItem(idx, { color: e.target.value })}
                          className="w-full h-8 rounded border border-[#252A3B] bg-[#151822] px-2 text-xs text-[#F3F4F6]"
                        >
                          {it.product.colors.map((c) => (
                            <option key={c.name} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={it.color}
                          onChange={(e) => updateItem(idx, { color: e.target.value })}
                          className="w-full h-8 rounded border border-[#252A3B] bg-[#151822] px-2 text-xs text-[#F3F4F6]"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] text-[#6B7280] mb-0.5">{t.products.quantity}</label>
                      <input
                        type="number"
                        min={1}
                        max={it.product.stock > 0 ? it.product.stock : 1000}
                        value={it.quantity}
                        onChange={(e) =>
                          updateItem(idx, { quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })
                        }
                        className="w-full h-8 rounded border border-[#252A3B] bg-[#151822] px-2 text-xs font-num text-[#F3F4F6]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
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
              {availableCommunes.length > 0 ? (
                <select
                  required
                  disabled={loadingCommunes}
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                >
                  <option value="">{t.products.selectCommune}</option>
                  {availableCommunes.map((c) => (
                    <option key={c.nom} value={c.nom}>{c.nom}</option>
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
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#9CA3AF]">
              {t.products.customerAddress} {!stopDesk && '*'}
            </label>
            <input
              type="text"
              required={!stopDesk}
              disabled={stopDesk}
              minLength={stopDesk ? undefined : 3}
              value={stopDesk ? '' : customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              placeholder={stopDesk ? t.products.stopDesk : ''}
              className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.sales.deliveryType}</label>
              <select
                value={stopDesk ? 'stop_desk' : 'home'}
                onChange={(e) => setStopDesk(e.target.value === 'stop_desk')}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              >
                <option value="home">{t.sales.homeDelivery}</option>
                <option value="stop_desk">{t.products.stopDesk}</option>
              </select>
            </div>

            {!isSupplierOnly && (
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#9CA3AF]">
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
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs font-num text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}
          </div>

          <div className="rounded-md border border-[#1E2230] bg-[#11141D] p-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#9CA3AF]">{t.sales.subtotal}</span>
              <span className="font-num font-medium text-[#F3F4F6]">
                {totalOrderValue.toLocaleString()} {t.currency}
              </span>
            </div>
            {!isSupplierOnly ? (
              <>
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">{t.sales.deliveryFee}</span>
                  <span className="font-num text-[#9CA3AF]">
                    {parsedDeliveryFee.toLocaleString()} {t.currency}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#1E2230]">
                  <span className="text-[#F3F4F6] font-semibold">{t.sales.grandTotal}</span>
                  <span className="font-num font-semibold text-indigo-400">
                    {grandTotal.toLocaleString()} {t.currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">{t.products.expectedCommission}</span>
                  <span className="font-num font-semibold text-amber-400">
                    {expectedCommission.toLocaleString()} {t.currency}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-[11px] text-[#9CA3AF] pt-1 border-t border-[#1E2230]">
                {t.sales.deliveryFeeNote}
              </div>
            )}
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
              disabled={submitting || items.length === 0}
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
