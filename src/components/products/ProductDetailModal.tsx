'use client';

import React, { useEffect, useState } from 'react';
import { X, Package } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiFetch, Product } from '@/lib/api';

interface VariantBreakdown {
  size: string;
  color: string;
  status: 'pending_admin' | 'awaiting_delivery' | 'in_delivery' | 'delivered';
  quantity: number;
  totalAmount?: number;
  commissionAmount?: number;
  earned?: number;
}

interface ProductDetailModalProps {
  productId: string | null;
  onClose: () => void;
}

export default function ProductDetailModal({ productId, onClose }: ProductDetailModalProps) {
  const { user, t } = useApp();
  const isSupplierOnly = Boolean(user?.isSupplier && !user?.isAdmin && !user?.isModerator);
  const [product, setProduct] = useState<Product | null>(null);
  const [breakdown, setBreakdown] = useState<VariantBreakdown[]>([]);
  const [activeImg, setActiveImg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    apiFetch<{ success: boolean; product: Product; variantBreakdown: VariantBreakdown[] }>(
      `/products/${productId}`
    )
      .then((res) => {
        setProduct(res.product);
        setBreakdown(res.variantBreakdown || []);
        const main = res.product.images?.find((i) => i.isMain)?.url || res.product.images?.[0]?.url || null;
        setActiveImg(main);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [productId]);

  if (!productId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-lg border border-[#252A3B] bg-[#151822] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2230] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#F3F4F6] truncate">
            {product?.name || t.products.details}
          </h2>
          <button type="button" onClick={onClose} className="p-1 text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading || !product ? (
            <div className="h-40 flex items-center justify-center text-xs text-[#9CA3AF]">...</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="aspect-square rounded-md border border-[#252A3B] bg-[#0E1017] overflow-hidden flex items-center justify-center">
                    {activeImg ? (
                      <img src={activeImg} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <Package className="w-10 h-10 text-[#2A3044]" />
                    )}
                  </div>
                  {product.images && product.images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {product.images.map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setActiveImg(img.url)}
                          className={`w-12 h-12 rounded border overflow-hidden shrink-0 cursor-pointer ${
                            activeImg === img.url ? 'border-indigo-500' : 'border-[#252A3B]'
                          }`}
                        >
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3 text-xs">
                  <div className="rounded-md border border-[#1E2230] bg-[#0E1017] p-3 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[#9CA3AF]">{t.products.category}</span>
                      <span className="text-[#F3F4F6] font-medium">
                        {(t.categories as Record<string, string>)[product.category] || product.category}
                      </span>
                    </div>
                    {product.barcode && (
                      <div className="flex justify-between">
                        <span className="text-[#9CA3AF]">{t.sales.barcodeLabel}</span>
                        <span className="font-mono text-indigo-400">{product.barcode}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#9CA3AF]">{t.products.price}</span>
                      <span className="font-num font-semibold text-[#F3F4F6]">
                        {product.price.toLocaleString()} {t.currency}
                      </span>
                    </div>
                    {!isSupplierOnly && (
                      <div className="flex justify-between">
                        <span className="text-[#9CA3AF]">{t.products.profitPct}</span>
                        <span className="font-num font-semibold text-indigo-400">
                          {product.profitPercentage}%
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#9CA3AF]">{t.products.stock}</span>
                      <span className="font-num">{product.stock}</span>
                    </div>
                    {!isSupplierOnly && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-[#9CA3AF]">{t.products.adSpend}</span>
                          <span className="font-num text-rose-400">
                            {(product.adSpend || 0).toLocaleString()} {t.currency}
                          </span>
                        </div>
                        {(product.supplier?.supplierInfo?.name || product.supplierName) && (
                          <div className="flex justify-between">
                            <span className="text-[#9CA3AF]">{t.products.supplier}</span>
                            <span className="text-indigo-300 font-medium">
                              {product.supplier?.supplierInfo?.name || product.supplier?.username || product.supplierName}
                              {product.supplier?.supplierInfo?.phone ? ` (${product.supplier.supplierInfo.phone})` : ''}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {product.description && (
                    <p className="text-[#9CA3AF] leading-relaxed">{product.description}</p>
                  )}

                  {product.sizes && product.sizes.length > 0 && (
                    <div>
                      <div className="text-[#9CA3AF] mb-1">{t.products.sizes}</div>
                      <div className="flex flex-wrap gap-1">
                        {product.sizes.map((s) => (
                          <span key={s} className="px-2 py-0.5 rounded bg-[#1C202E] border border-[#252A3B]">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {product.colors && product.colors.length > 0 && (
                    <div>
                      <div className="text-[#9CA3AF] mb-1">{t.products.colors}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {product.colors.map((c) => (
                          <span
                            key={c.name}
                            className="px-2 py-0.5 rounded bg-[#1C202E] border border-[#252A3B] inline-flex items-center gap-1.5"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-white/20"
                              style={{ backgroundColor: c.hex }}
                            />
                            {c.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-md border border-[#1E2230] bg-[#0E1017] overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-[#1E2230] text-xs font-semibold text-[#9CA3AF]">
                  {t.products.variantBreakdownTitle}
                </div>
                {breakdown.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-[#6B7280]">{t.dashboard.noData}</div>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#1E2230] text-[#6B7280]">
                        <th className="text-start px-3.5 py-2">{t.sales.variant}</th>
                        <th className="text-center px-3.5 py-2">{t.sales.status}</th>
                        <th className="text-end px-3.5 py-2">{t.sales.qty}</th>
                        <th className="text-end px-3.5 py-2">
                          {isSupplierOnly ? t.suppliers.totalEarned : t.sales.commission}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C202E]">
                      {breakdown.map((v, idx) => (
                        <tr key={idx}>
                          <td className="px-3.5 py-2 font-medium text-[#F3F4F6]">
                            {v.size} / {v.color}
                          </td>
                          <td className="px-3.5 py-2 text-center">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-[10px] border ${
                                v.status === 'delivered'
                                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                              }`}
                            >
                              {t.sales[v.status]}
                            </span>
                          </td>
                          <td className="px-3.5 py-2 text-end font-num">{v.quantity}</td>
                          <td className="px-3.5 py-2 text-end font-num text-indigo-400">
                            {(isSupplierOnly ? v.earned || 0 : v.commissionAmount || 0).toLocaleString()} {t.currency}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
