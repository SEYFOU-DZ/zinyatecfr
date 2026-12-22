'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Boxes, Lock, User as UserIcon, ArrowRight } from 'lucide-react';
import { apiFetch, User } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function LoginPage() {
  const { user, setUser, t } = useApp();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      const isSupplierOnly = Boolean(user.isSupplier && !user.isAdmin && !user.isModerator);
      router.replace(isSupplierOnly ? '/supplier' : '/');
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setUser(res.user);
      const isSupplierOnly = Boolean(res.user.isSupplier && !res.user.isAdmin && !res.user.isModerator);
      router.replace(isSupplierOnly ? '/supplier' : '/');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E1017] flex flex-col">
      <header className="h-14 border-b border-[#1E2230] bg-[#11141D] px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
            <Boxes className="w-4 h-4 text-indigo-400" />
          </div>
          <span className="font-semibold tracking-tight text-sm text-[#F3F4F6]">{t.brand}</span>
        </div>
        <LanguageSwitcher />
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-lg border border-[#252A3B] bg-[#151822] p-6 space-y-5">
          <div className="space-y-1">
            <h1 className="text-base font-semibold text-[#F3F4F6]">{t.auth.loginTitle}</h1>
            <p className="text-xs text-[#9CA3AF]">{t.auth.loginSub}</p>
          </div>

          {error && (
            <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#9CA3AF]">
                {t.auth.username}
              </label>
              <div className="relative">
                <UserIcon className="w-3.5 h-3.5 text-[#6B7280] absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] ps-9 pe-3 text-sm text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
                  placeholder="username"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#9CA3AF]">
                {t.auth.password}
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-[#6B7280] absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] ps-9 pe-3 text-sm text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-9 rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{loading ? '...' : t.auth.loginBtn}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="pt-3 border-t border-[#1E2230] text-center text-xs text-[#9CA3AF]">
            {t.auth.noAccount}{' '}
            <Link href="/register" className="text-indigo-400 hover:text-indigo-300 font-medium">
              {t.auth.createOne}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
