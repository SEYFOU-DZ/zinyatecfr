'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Store,
  Plus,
  Search,
  Phone,
  MapPin,
  Package,
  ArrowLeft,
  X,
  KeyRound,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import { useApp } from '@/context/AppContext';
import { apiFetch, Product } from '@/lib/api';

interface SupplierItem {
  id: string;
  username: string;
  supplierInfo: {
    name: string;
    phone: string;
    address: string;
    notes: string;
  };
  apiKeyPrefix?: string | null;
  productCount: number;
  totalStock: number;
  totalAdSpend?: number;
  soldUnits?: number;
  pendingOrders?: number;
  realizedRevenue?: number;
  realizedCommission?: number;
  totalSoldUnits?: number;
  totalInDeliveryUnits?: number;
  totalRealizedRevenue?: number;
  totalRealizedCommission?: number;
  netProfit?: number;
  createdAt: string;
}

export default function SuppliersPage() {
  const { t } = useApp();
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedSupplier, setSelectedSupplier] = useState<SupplierItem | null>(null);
  const [supplierProducts, setSupplierProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [freshApiKey, setFreshApiKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [regenLoading, setRegenLoading] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const params = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<{ success: boolean; suppliers: SupplierItem[] }>(
        `/suppliers${params}`
      );
      setSuppliers(res.suppliers || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const openSupplierDetail = async (sup: SupplierItem) => {
    setSelectedSupplier(sup);
    setFreshApiKey(null);
    setCopiedKey(false);
    setLoadingProducts(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        supplier: SupplierItem;
        products: Product[];
      }>(`/suppliers/${sup.id}`);
      setSelectedSupplier(res.supplier);
      setSupplierProducts(res.products || []);
    } catch {
      setSupplierProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleRegenerateKey = async (supplierId: string) => {
    setRegenLoading(true);
    setCopiedKey(false);
    try {
      const res = await apiFetch<{ success: boolean; apiKey: string; apiKeyPrefix: string }>(
        `/suppliers/${supplierId}/api-key`,
        { method: 'POST' }
      );
      setFreshApiKey(res.apiKey);
      setSelectedSupplier((prev) =>
        prev ? { ...prev, apiKeyPrefix: res.apiKeyPrefix } : prev
      );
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

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        supplier: SupplierItem;
        apiKey?: string;
      }>('/suppliers', {
        method: 'POST',
        body: JSON.stringify({
          username: username.trim(),
          password,
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          notes: notes.trim(),
        }),
      });
      setAddOpen(false);
      setUsername('');
      setPassword('');
      setName('');
      setPhone('');
      setAddress('');
      setNotes('');
      await loadSuppliers();
      if (res.supplier?.id) {
        setSelectedSupplier(res.supplier);
        setSupplierProducts([]);
        setFreshApiKey(res.apiKey || null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create supplier');
    } finally {
      setCreating(false);
    }
  };

  const fmt = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t.currency}`;
  const catLabel = (key: string) => (t.categories as Record<string, string>)[key] || key;
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

  return (
    <DashboardShell requireAdminOnly>
      <div className="space-y-5">
        {selectedSupplier ? (
          <>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedSupplier(null);
                  setSupplierProducts([]);
                  setFreshApiKey(null);
                }}
                className="text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t.suppliers.backToSuppliers}
              </button>
              <h1 className="text-lg font-semibold text-[#F3F4F6] tracking-tight flex items-center gap-2">
                <Store className="w-5 h-5 text-indigo-400" />
                {selectedSupplier.supplierInfo.name || selectedSupplier.username}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#9CA3AF]">
                <span className="font-mono">@{selectedSupplier.username}</span>
                {selectedSupplier.supplierInfo.phone && (
                  <span className="inline-flex items-center gap-1 font-num">
                    <Phone className="w-3 h-3" />
                    {selectedSupplier.supplierInfo.phone}
                  </span>
                )}
                {selectedSupplier.supplierInfo.address && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {selectedSupplier.supplierInfo.address}
                  </span>
                )}
              </div>
              {selectedSupplier.supplierInfo.notes && (
                <p className="text-xs text-[#6B7280]">{selectedSupplier.supplierInfo.notes}</p>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-3.5">
                <div className="text-[11px] text-[#9CA3AF]">{t.suppliers.soldUnits}</div>
                <div className="text-lg font-semibold font-num text-indigo-400 mt-1">
                  {selectedSupplier.totalSoldUnits ?? selectedSupplier.soldUnits ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-3.5">
                <div className="text-[11px] text-[#9CA3AF]">{t.sales.adSpendTotal}</div>
                <div className="text-lg font-semibold font-num text-rose-400 mt-1">
                  {fmt(selectedSupplier.totalAdSpend || 0)}
                </div>
              </div>
              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-3.5">
                <div className="text-[11px] text-[#9CA3AF]">{t.sales.commission}</div>
                <div className="text-lg font-semibold font-num text-[#F3F4F6] mt-1">
                  {fmt(selectedSupplier.totalRealizedCommission ?? selectedSupplier.realizedCommission ?? 0)}
                </div>
              </div>
              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-3.5">
                <div className="text-[11px] text-[#9CA3AF]">{t.sales.netProfitLabel}</div>
                <div
                  className={`text-lg font-semibold font-num mt-1 ${
                    (selectedSupplier.netProfit || 0) >= 0 ? 'text-indigo-400' : 'text-rose-400'
                  }`}
                >
                  {fmt(selectedSupplier.netProfit || 0)}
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
                  onClick={() => handleRegenerateKey(selectedSupplier.id)}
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
                  {selectedSupplier.apiKeyPrefix || '—'}
                </div>
              )}

              <div className="rounded bg-[#0E1017] border border-[#1E2230] p-2.5 text-[11px] font-mono text-[#9CA3AF] overflow-x-auto">
                POST {apiBase}/v1/external/orders  ·  Header: X-API-Key: zyn_sup_...
              </div>
            </div>

            <div className="rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1E2230] text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                {t.suppliers.supplierProductsTitle} ({supplierProducts.length})
              </div>
              {loadingProducts ? (
                <div className="p-8 text-center text-xs text-[#9CA3AF]">...</div>
              ) : supplierProducts.length === 0 ? (
                <div className="p-10 text-center text-xs text-[#6B7280]">{t.dashboard.noData}</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#1E2230] text-[#6B7280] bg-[#11141D]">
                        <th className="text-start font-medium px-4 py-2.5">{t.sales.product}</th>
                        <th className="text-start font-medium px-4 py-2.5">{t.sales.barcodeLabel}</th>
                        <th className="text-start font-medium px-4 py-2.5">{t.products.category}</th>
                        <th className="text-end font-medium px-4 py-2.5">{t.products.price}</th>
                        <th className="text-end font-medium px-4 py-2.5">{t.products.stock}</th>
                        <th className="text-end font-medium px-4 py-2.5">{t.products.adSpend}</th>
                        <th className="text-end font-medium px-4 py-2.5">{t.products.soldCount}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C202E]">
                      {supplierProducts.map((p) => {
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
                            <td className="px-4 py-2.5 text-end font-num">
                              {p.price.toLocaleString()} {t.currency}
                            </td>
                            <td className="px-4 py-2.5 text-end font-num">{p.stock}</td>
                            <td className="px-4 py-2.5 text-end font-num text-rose-400">
                              {(p.adSpend || 0).toLocaleString()} {t.currency}
                            </td>
                            <td className="px-4 py-2.5 text-end font-num text-indigo-400">
                              {p.stats?.deliveredUnits || 0}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-lg font-semibold text-[#F3F4F6] tracking-tight flex items-center gap-2">
                  <Store className="w-5 h-5 text-indigo-400" />
                  {t.suppliers.title}
                </h1>
                <p className="text-xs text-[#9CA3AF] mt-0.5">{t.suppliers.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setAddOpen(true);
                }}
                className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                {t.suppliers.addSupplier}
              </button>
            </div>

            <div className="relative max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#6B7280] absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.suppliers.searchPlaceholder}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#151822] ps-9 pe-3 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
              />
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-40 rounded-lg border border-[#1E2230] bg-[#151822] animate-pulse"
                  />
                ))}
              </div>
            ) : suppliers.length === 0 ? (
              <div className="rounded-lg border border-[#252A3B] bg-[#151822] py-16 text-center space-y-2">
                <Store className="w-8 h-8 text-[#374151] mx-auto" />
                <div className="text-xs text-[#9CA3AF]">{t.suppliers.noSuppliers}</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {suppliers.map((sup) => (
                  <div
                    key={sup.id}
                    onClick={() => openSupplierDetail(sup)}
                    className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-3 hover:border-indigo-500/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#F3F4F6] truncate">
                          {sup.supplierInfo.name || sup.username}
                        </h3>
                        <div className="text-[11px] font-mono text-indigo-400">@{sup.username}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-[10px] font-num text-indigo-300 shrink-0">
                        {sup.productCount} {t.suppliers.productsCount}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded bg-[#0E1017] border border-[#1E2230] px-2.5 py-1.5">
                        <div className="text-[#6B7280]">{t.suppliers.soldUnits}</div>
                        <div className="font-num font-semibold text-indigo-400">{sup.soldUnits || 0}</div>
                      </div>
                      <div className="rounded bg-[#0E1017] border border-[#1E2230] px-2.5 py-1.5">
                        <div className="text-[#6B7280]">{t.sales.adSpendTotal}</div>
                        <div className="font-num font-semibold text-rose-400">
                          {(sup.totalAdSpend || 0).toLocaleString()} {t.currency}
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#1E2230] flex items-center justify-between text-xs">
                      <span className="text-[#6B7280]">
                        {t.suppliers.totalStock}:{' '}
                        <strong className="font-num text-[#F3F4F6]">{sup.totalStock}</strong>
                      </span>
                      <span className="text-indigo-400 font-medium">{t.suppliers.viewProducts}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[92vh] rounded-lg border border-[#252A3B] bg-[#151822] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#1E2230] flex items-center justify-between shrink-0">
              <h2 className="text-sm font-semibold text-[#F3F4F6]">{t.suppliers.addSupplier}</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1 text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSupplier} className="flex-1 overflow-y-auto p-5 space-y-3.5">
              {error && (
                <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#9CA3AF]">{t.suppliers.username} *</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
                    placeholder="supplier1"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#9CA3AF]">{t.suppliers.password} *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
                    placeholder="••••••"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#9CA3AF]">{t.suppliers.name} *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#9CA3AF]">{t.suppliers.phone}</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs font-num text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#9CA3AF]">{t.suppliers.address}</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#9CA3AF]">{t.suppliers.notes}</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-md border border-[#252A3B] bg-[#0E1017] p-2.5 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="h-9 px-4 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-xs font-medium text-[#9CA3AF] cursor-pointer"
                >
                  {t.products.cancel}
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="h-9 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                >
                  {creating ? t.suppliers.creating : t.suppliers.createBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
