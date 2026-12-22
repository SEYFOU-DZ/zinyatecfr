'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Truck,
  Megaphone,
  Wallet,
  Package,
  ArrowUpRight,
} from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import { useApp } from '@/context/AppContext';
import { apiFetch, Sale } from '@/lib/api';

interface OverviewData {
  kpis: {
    totalProducts: number;
    realizedRevenue: number;
    realizedProfit: number;
    deliveredUnits: number;
    deliveredOrders: number;
    inDeliveryRevenue: number;
    inDeliveryProfit: number;
    inDeliveryUnits: number;
    inDeliveryOrders: number;
    totalAdSpend: number;
    netProfit: number;
  };
  byCategory: {
    category: string;
    productCount: number;
    totalStock: number;
    adSpend: number;
    deliveredUnits: number;
    inDeliveryUnits: number;
    realizedRevenue: number;
    realizedProfit: number;
    inDeliveryRevenue: number;
    inDeliveryProfit: number;
  }[];
  topProducts: {
    _id: string;
    productName: string;
    category: string;
    totalUnits: number;
    deliveredUnits: number;
    inDeliveryUnits: number;
    realizedProfit: number;
    inDeliveryProfit: number;
  }[];
  recentSales: Sale[];
}

export default function DashboardPage() {
  const { user, t } = useApp();
  const isSupplierOnly = Boolean(user?.isSupplier && !user?.isAdmin && !user?.isModerator);
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || isSupplierOnly) return;
    apiFetch<{ success: boolean } & OverviewData>('/analytics/overview')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, isSupplierOnly]);

  const fmt = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t.currency}`;
  const catLabel = (key: string) =>
    (t.categories as Record<string, string>)[key] || key;

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-lg font-semibold text-[#F3F4F6] tracking-tight">
              {t.dashboard.title}
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-0.5">{t.dashboard.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/products"
              className="h-8 px-3 rounded-md border border-[#252A3B] bg-[#151822] hover:bg-[#1C202E] text-xs font-medium text-[#F3F4F6] inline-flex items-center gap-1.5 transition-colors"
            >
              <Package className="w-3.5 h-3.5 text-indigo-400" />
              {t.nav.products}
            </Link>
            <Link
              href="/finance"
              className="h-8 px-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <Wallet className="w-3.5 h-3.5" />
              {t.nav.finance}
            </Link>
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
                  <span className="text-xs text-[#9CA3AF]">{t.dashboard.realizedProfit}</span>
                  <TrendingUp className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="text-xl font-semibold text-indigo-400 font-num">
                  {fmt(data.kpis.realizedProfit)}
                </div>
                <div className="text-[11px] text-[#6B7280] flex items-center justify-between">
                  <span>{t.dashboard.realizedRevenue}</span>
                  <span className="font-num text-[#9CA3AF]">{fmt(data.kpis.realizedRevenue)}</span>
                </div>
              </div>

              <div className="rounded-lg border border-amber-500/25 bg-[#151822] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-amber-300/90">{t.dashboard.inDeliveryMoney}</span>
                  <Truck className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-xl font-semibold text-amber-400 font-num">
                  {fmt(data.kpis.inDeliveryRevenue)}
                </div>
                <div className="text-[11px] text-[#9CA3AF] flex items-center justify-between">
                  <span>{t.dashboard.inDeliveryProfit}</span>
                  <span className="font-num text-amber-300">
                    {fmt(data.kpis.inDeliveryProfit)} ({data.kpis.inDeliveryUnits})
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#9CA3AF]">{t.dashboard.netProfit}</span>
                  <Wallet className="w-4 h-4 text-sky-400" />
                </div>
                <div
                  className={`text-xl font-semibold font-num ${
                    data.kpis.netProfit >= 0 ? 'text-[#F3F4F6]' : 'text-rose-400'
                  }`}
                >
                  {fmt(data.kpis.netProfit)}
                </div>
                <div className="text-[11px] text-[#6B7280] flex items-center justify-between">
                  <span>{t.dashboard.unitsDelivered}</span>
                  <span className="font-num text-[#9CA3AF]">{data.kpis.deliveredUnits}</span>
                </div>
              </div>

              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#9CA3AF]">{t.dashboard.totalAdSpend}</span>
                  <Megaphone className="w-4 h-4 text-rose-400" />
                </div>
                <div className="text-xl font-semibold text-rose-400 font-num">
                  {fmt(data.kpis.totalAdSpend)}
                </div>
                <div className="text-[11px] text-[#6B7280] flex items-center justify-between">
                  <span>{t.dashboard.totalProducts}</span>
                  <span className="font-num text-[#9CA3AF]">{data.kpis.totalProducts}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#1E2230] flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                    {t.dashboard.byCategory}
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#1E2230] text-[#6B7280] bg-[#11141D]">
                        <th className="text-start font-medium px-4 py-2.5">{t.dashboard.category}</th>
                        <th className="text-end font-medium px-4 py-2.5">{t.dashboard.productsCount}</th>
                        <th className="text-end font-medium px-4 py-2.5">{t.dashboard.sold}</th>
                        <th className="text-end font-medium px-4 py-2.5">{t.dashboard.inDelivery}</th>
                        <th className="text-end font-medium px-4 py-2.5">{t.dashboard.profit}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C202E]">
                      {data.byCategory.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-[#6B7280]">
                            {t.dashboard.noData}
                          </td>
                        </tr>
                      ) : (
                        data.byCategory.map((cat) => (
                          <tr key={cat.category} className="hover:bg-[#191D29]">
                            <td className="px-4 py-2.5 font-medium text-[#F3F4F6]">
                              {catLabel(cat.category)}
                            </td>
                            <td className="px-4 py-2.5 text-end font-num text-[#9CA3AF]">
                              {cat.productCount}
                            </td>
                            <td className="px-4 py-2.5 text-end font-num text-[#F3F4F6]">
                              {cat.deliveredUnits}
                            </td>
                            <td className="px-4 py-2.5 text-end font-num text-amber-400">
                              {cat.inDeliveryUnits}
                            </td>
                            <td className="px-4 py-2.5 text-end font-num text-indigo-400">
                              {fmt(cat.realizedProfit)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#1E2230] flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                    {t.dashboard.topProducts}
                  </h2>
                  <Link href="/sales" className="text-[11px] text-indigo-400 hover:underline inline-flex items-center gap-0.5">
                    {t.nav.sales}
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="divide-y divide-[#1C202E]">
                  {data.topProducts.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-[#6B7280]">
                      {t.dashboard.noData}
                    </div>
                  ) : (
                    data.topProducts.map((p) => (
                      <div key={p._id} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#191D29]">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#F3F4F6] truncate">
                            {p.productName}
                          </div>
                          <div className="text-[11px] text-[#6B7280] mt-0.5">
                            {catLabel(p.category)} · {p.deliveredUnits} {t.products.soldCount} ·{' '}
                            <span className="text-amber-400">{p.inDeliveryUnits} {t.products.inDeliveryCount}</span>
                          </div>
                        </div>
                        <div className="text-xs font-num font-medium text-indigo-400 shrink-0">
                          {fmt(p.realizedProfit)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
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
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.product}</th>
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.variant}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.qty}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.total}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.sales.commission}</th>
                      <th className="text-center font-medium px-4 py-2.5">{t.sales.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C202E]">
                    {data.recentSales.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-[#6B7280]">
                          {t.dashboard.noData}
                        </td>
                      </tr>
                    ) : (
                      data.recentSales.map((s) => (
                        <tr key={s._id} className="hover:bg-[#191D29]">
                          <td className="px-4 py-2.5 font-medium text-[#F3F4F6]">{s.productName}</td>
                          <td className="px-4 py-2.5 text-[#9CA3AF]">
                            {s.size} / {s.color}
                          </td>
                          <td className="px-4 py-2.5 text-end font-num">{s.quantity}</td>
                          <td className="px-4 py-2.5 text-end font-num">{fmt(s.totalAmount)}</td>
                          <td className="px-4 py-2.5 text-end font-num text-indigo-400">
                            {fmt(s.commissionAmount || 0)}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium border ${
                                s.status === 'delivered'
                                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                                  : s.status === 'cancelled'
                                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                                  : s.status === 'pending_admin'
                                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                  : s.status === 'awaiting_delivery'
                                  ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                              }`}
                            >
                              {t.sales[s.status]}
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
    </DashboardShell>
  );
}
