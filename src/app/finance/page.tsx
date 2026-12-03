'use client';

import React, { useEffect, useState } from 'react';
import { Truck, TrendingUp, Megaphone, Wallet } from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import { useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';

interface ProductFinancial {
  id: string;
  name: string;
  category: string;
  price: number;
  profitPercentage: number;
  adSpend: number;
  stock: number;
  deliveredUnits: number;
  inDeliveryUnits: number;
  realizedRevenue: number;
  realizedProfit: number;
  inDeliveryRevenue: number;
  inDeliveryProfit: number;
  netProfit: number;
}

interface OverviewKpis {
  realizedRevenue: number;
  realizedProfit: number;
  inDeliveryRevenue: number;
  inDeliveryProfit: number;
  totalAdSpend: number;
  netProfit: number;
}

export default function FinancePage() {
  const { t } = useApp();
  const [kpis, setKpis] = useState<OverviewKpis | null>(null);
  const [rows, setRows] = useState<ProductFinancial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<{ success: boolean; kpis: OverviewKpis }>('/analytics/overview'),
      apiFetch<{ success: boolean; financials: ProductFinancial[] }>('/analytics/products'),
    ])
      .then(([ov, prod]) => {
        setKpis(ov.kpis);
        setRows(prod.financials || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const fmt = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t.currency}`;
  const catLabel = (key: string) => (t.categories as Record<string, string>)[key] || key;

  return (
    <DashboardShell>
      <div className="space-y-5">
        <div>
          <h1 className="text-lg font-semibold text-[#F3F4F6] tracking-tight">
            {t.finance.title}
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-0.5">{t.finance.subtitle}</p>
        </div>

        {loading || !kpis ? (
          <div className="h-40 rounded-lg border border-[#1E2230] bg-[#151822] animate-pulse" />
        ) : (
          <>
            <div className="rounded-lg border border-amber-500/25 bg-[#151822] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4 text-amber-400" />
                </div>
                <h2 className="text-xs font-semibold text-amber-300">
                  {t.finance.inDeliveryBannerTitle}
                </h2>
              </div>
              <div className="flex items-center gap-6 shrink-0">
                <div>
                  <div className="text-[11px] text-[#9CA3AF]">{t.finance.totalOrderInTransit}</div>
                  <div className="text-base font-semibold font-num text-[#F3F4F6]">
                    {fmt(kpis.inDeliveryRevenue)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-amber-300/80">{t.finance.expectedProfitInTransit}</div>
                  <div className="text-base font-semibold font-num text-amber-400">
                    {fmt(kpis.inDeliveryProfit)}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-1.5">
                <div className="text-xs text-[#9CA3AF] flex items-center justify-between">
                  <span>{t.finance.grossRevenue}</span>
                  <TrendingUp className="w-3.5 h-3.5 text-[#9CA3AF]" />
                </div>
                <div className="text-lg font-semibold font-num text-[#F3F4F6]">
                  {fmt(kpis.realizedRevenue)}
                </div>
              </div>

              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-1.5">
                <div className="text-xs text-[#9CA3AF] flex items-center justify-between">
                  <span>{t.finance.earnedProfit}</span>
                  <Wallet className="w-3.5 h-3.5 text-indigo-400" />
                </div>
                <div className="text-lg font-semibold font-num text-indigo-400">
                  {fmt(kpis.realizedProfit)}
                </div>
              </div>

              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-1.5">
                <div className="text-xs text-[#9CA3AF] flex items-center justify-between">
                  <span>{t.finance.adSpend}</span>
                  <Megaphone className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <div className="text-lg font-semibold font-num text-rose-400">
                  {fmt(kpis.totalAdSpend)}
                </div>
              </div>

              <div className="rounded-lg border border-[#252A3B] bg-[#151822] p-4 space-y-1.5">
                <div className="text-xs text-[#9CA3AF] flex items-center justify-between">
                  <span>{t.finance.netProfit}</span>
                  <Wallet className="w-3.5 h-3.5 text-sky-400" />
                </div>
                <div
                  className={`text-lg font-semibold font-num ${
                    kpis.netProfit >= 0 ? 'text-indigo-400' : 'text-rose-400'
                  }`}
                >
                  {fmt(kpis.netProfit)}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1E2230] text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                {t.finance.productTableTitle}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#1E2230] text-[#6B7280] bg-[#11141D]">
                      <th className="text-start font-medium px-4 py-2.5">{t.sales.product}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.products.price}</th>
                      <th className="text-end font-medium px-4 py-2.5">%</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.products.soldCount}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.products.inDeliveryCount}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.finance.earnedProfit}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.finance.pendingProfit}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.finance.adSpend}</th>
                      <th className="text-end font-medium px-4 py-2.5">{t.finance.netProfit}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C202E]">
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-[#6B7280]">
                          {t.dashboard.noData}
                        </td>
                      </tr>
                    ) : (
                      rows.map((r) => (
                        <tr key={r.id} className="hover:bg-[#191D29]">
                          <td className="px-4 py-2.5">
                            <div className="font-medium text-[#F3F4F6]">{r.name}</div>
                            <div className="text-[11px] text-[#6B7280]">{catLabel(r.category)}</div>
                          </td>
                          <td className="px-4 py-2.5 text-end font-num">{fmt(r.price)}</td>
                          <td className="px-4 py-2.5 text-end font-num text-[#9CA3AF]">
                            {r.profitPercentage}%
                          </td>
                          <td className="px-4 py-2.5 text-end font-num">{r.deliveredUnits}</td>
                          <td className="px-4 py-2.5 text-end font-num text-amber-400">
                            {r.inDeliveryUnits}
                          </td>
                          <td className="px-4 py-2.5 text-end font-num text-indigo-400">
                            {fmt(r.realizedProfit)}
                          </td>
                          <td className="px-4 py-2.5 text-end font-num text-amber-400">
                            {fmt(r.inDeliveryProfit)}
                          </td>
                          <td className="px-4 py-2.5 text-end font-num text-rose-400">
                            {fmt(r.adSpend)}
                          </td>
                          <td
                            className={`px-4 py-2.5 text-end font-num font-semibold ${
                              r.netProfit >= 0 ? 'text-[#F3F4F6]' : 'text-rose-400'
                            }`}
                          >
                            {fmt(r.netProfit)}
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
