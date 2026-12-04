'use client';

import React, { useState } from 'react';
import { X, Megaphone } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiFetch, Product } from '@/lib/api';

interface AdSpendModalProps {
  product: Product | null;
  onClose: () => void;
  onUpdated: () => void;
}

export default function AdSpendModal({ product, onClose, onUpdated }: AdSpendModalProps) {
  const { t } = useApp();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiFetch(`/products/${product._id}/ad-spend`, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(amount), note }),
      });
      setAmount('');
      setNote('');
      onUpdated();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to log ad spend');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-md max-h-[92vh] rounded-lg border border-[#252A3B] bg-[#151822] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2230] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-rose-400" />
            <h2 className="text-sm font-semibold text-[#F3F4F6]">{t.products.addAdSpendTitle}</h2>
          </div>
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

          <div className="rounded-md border border-[#1E2230] bg-[#0E1017] p-3 flex items-center justify-between text-xs">
            <span className="font-medium text-[#F3F4F6] truncate">{product.name}</span>
            <span className="font-num text-rose-400 shrink-0">
              {product.adSpend.toLocaleString()} {t.currency}
            </span>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.adAmount} *</label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs font-num text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              placeholder="1500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.adNote}</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
            />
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
              className="h-9 px-4 rounded-md bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
            >
              {submitting ? '...' : t.products.addAdBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
