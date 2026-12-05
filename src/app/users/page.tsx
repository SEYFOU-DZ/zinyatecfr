'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Search, ShieldCheck } from 'lucide-react';
import DashboardShell from '@/components/DashboardShell';
import { useApp } from '@/context/AppContext';
import { apiFetch, User } from '@/lib/api';

export default function UsersPage() {
  const { user: currentUser, t } = useApp();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<{ success: boolean; users: User[] }>(`/users${params}`);
      setUsers(res.users || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleRole = async (target: User, field: 'isAdmin' | 'isModerator' | 'isSupplier') => {
    setUpdatingId(target.id);
    try {
      const res = await apiFetch<{ success: boolean; user: User }>(`/users/${target.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: !target[field] }),
      });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
    } catch {
      // ignore
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <DashboardShell requireAdminOnly>
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-[#F3F4F6] tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              {t.users.title}
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-0.5">{t.users.subtitle}</p>
          </div>
        </div>

        <div className="relative max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#6B7280] absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.users.searchPlaceholder}
            className="w-full h-9 rounded-md border border-[#252A3B] bg-[#151822] ps-9 pe-3 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="rounded-lg border border-[#252A3B] bg-[#151822] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#1E2230] text-[#6B7280] bg-[#11141D]">
                  <th className="text-start font-medium px-4 py-2.5">{t.users.username}</th>
                  <th className="text-start font-medium px-4 py-2.5">{t.users.role}</th>
                  <th className="text-center font-medium px-4 py-2.5">{t.users.isModerator}</th>
                  <th className="text-center font-medium px-4 py-2.5">{t.users.isSupplier}</th>
                  <th className="text-center font-medium px-4 py-2.5">{t.users.isAdmin}</th>
                  <th className="text-end font-medium px-4 py-2.5">{t.users.joined}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C202E]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[#6B7280]">
                      ...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[#6B7280]">
                      {t.dashboard.noData}
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    const roleText = u.isAdmin
                      ? t.roles.admin
                      : u.isModerator
                      ? t.roles.moderator
                      : u.isSupplier
                      ? t.roles.supplier
                      : t.roles.pending;

                    return (
                      <tr key={u.id} className="hover:bg-[#191D29]">
                        <td className="px-4 py-3 font-mono font-medium text-[#F3F4F6]">
                          {u.username}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-[11px] border ${
                              u.isAdmin
                                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                                : u.isModerator
                                ? 'bg-sky-500/10 text-sky-400 border-sky-500/25'
                                : u.isSupplier
                                ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                            }`}
                          >
                            {roleText}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            disabled={updatingId === u.id}
                            onClick={() => toggleRole(u, 'isModerator')}
                            className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                              u.isModerator ? 'bg-sky-600' : 'bg-[#252A3B]'
                            }`}
                          >
                            <span
                              className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform mx-0.5 ${
                                u.isModerator ? 'translate-x-5 rtl:-translate-x-5' : ''
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            disabled={updatingId === u.id}
                            onClick={() => toggleRole(u, 'isSupplier')}
                            className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                              u.isSupplier ? 'bg-indigo-500' : 'bg-[#252A3B]'
                            }`}
                          >
                            <span
                              className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform mx-0.5 ${
                                u.isSupplier ? 'translate-x-5 rtl:-translate-x-5' : ''
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            disabled={updatingId === u.id || isSelf}
                            onClick={() => toggleRole(u, 'isAdmin')}
                            className={`w-10 h-5 rounded-full transition-colors relative ${
                              isSelf ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                            } ${u.isAdmin ? 'bg-indigo-600' : 'bg-[#252A3B]'}`}
                          >
                            <span
                              className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform mx-0.5 ${
                                u.isAdmin ? 'translate-x-5 rtl:-translate-x-5' : ''
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-end font-num text-[#9CA3AF]">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
