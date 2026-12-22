'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Truck,
  Wallet,
  Users,
  LogOut,
  Menu,
  X,
  ShieldAlert,
  Boxes,
  Store,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import LanguageSwitcher from './LanguageSwitcher';

interface DashboardShellProps {
  children: React.ReactNode;
  requireAdminOnly?: boolean;
}

export default function DashboardShell({ children, requireAdminOnly = false }: DashboardShellProps) {
  const { user, authLoading, t, logout } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    } else if (!authLoading && user) {
      const isSupplierOnly = Boolean(user.isSupplier && !user.isAdmin && !user.isModerator);
      const allowedSupplierPaths = ['/supplier', '/products', '/sales'];
      if (isSupplierOnly && !allowedSupplierPaths.includes(pathname)) {
        router.replace('/supplier');
      } else if (requireAdminOnly && !user.isAdmin) {
        router.replace(isSupplierOnly ? '/supplier' : '/');
      }
    }
  }, [authLoading, user, requireAdminOnly, pathname, router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isSupplierOnlyCheck = Boolean(user?.isSupplier && !user?.isAdmin && !user?.isModerator);
  const allowedSupplierPathsCheck = ['/supplier', '/products', '/sales'];
  const isRedirecting = Boolean(
    user &&
      ((isSupplierOnlyCheck && !allowedSupplierPathsCheck.includes(pathname)) ||
        (requireAdminOnly && !user.isAdmin))
  );

  if (authLoading || !user || isRedirecting) {
    return (
      <div className="min-h-screen bg-[#0E1017] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-[#252A3B] border-t-indigo-500 rounded-full animate-spin" />
          <span className="text-xs text-[#9CA3AF] font-mono tracking-wider uppercase">
            zinyatec
          </span>
        </div>
      </div>
    );
  }

  if (!user.isAdmin && !user.isModerator && !user.isSupplier) {
    return (
      <div className="min-h-screen bg-[#0E1017] flex flex-col">
        <header className="h-14 border-b border-[#1E2230] px-4 sm:px-6 flex items-center justify-between bg-[#11141D]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <Boxes className="w-4 h-4 text-indigo-400" />
            </div>
            <span className="font-semibold tracking-tight text-sm text-[#F3F4F6]">{t.brand}</span>
          </div>
          <LanguageSwitcher />
        </header>
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg border border-[#252A3B] bg-[#151822] p-6 space-y-4">
            <div className="w-10 h-10 rounded-md bg-amber-500/10 border border-amber-500/25 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-base font-semibold text-[#F3F4F6]">{t.auth.pendingTitle}</h1>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">{t.auth.pendingDesc}</p>
            </div>
            <div className="rounded-md border border-[#1E2230] bg-[#0E1017] px-3 py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#9CA3AF]">{t.auth.username}</span>
              <span className="font-mono text-[#F3F4F6]">{user.username}</span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.replace('/login');
              }}
              className="w-full h-9 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-xs font-medium text-[#F3F4F6] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t.nav.logout}
            </button>
          </div>
        </main>
      </div>
    );
  }

  const isSupplierOnly = Boolean(user.isSupplier && !user.isAdmin && !user.isModerator);

  const navItems = isSupplierOnly
    ? [
        { href: '/supplier', label: t.nav.supplierPortal, icon: LayoutDashboard, show: true },
        { href: '/products', label: t.nav.products, icon: Package, show: true },
        { href: '/sales', label: t.nav.sales, icon: Truck, show: true },
      ]
    : [
        { href: '/', label: t.nav.overview, icon: LayoutDashboard, show: true },
        { href: '/products', label: t.nav.products, icon: Package, show: true },
        { href: '/sales', label: t.nav.sales, icon: Truck, show: true },
        { href: '/finance', label: t.nav.finance, icon: Wallet, show: true },
        { href: '/suppliers', label: t.nav.suppliers, icon: Store, show: user.isAdmin },
        { href: '/users', label: t.nav.users, icon: Users, show: user.isAdmin },
      ].filter((item) => item.show);

  const roleLabel = user.isAdmin
    ? t.roles.admin
    : user.isModerator
    ? t.roles.moderator
    : t.roles.supplier;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#11141D] border-e border-[#1E2230]">
      <div className="h-14 px-4 border-b border-[#1E2230] flex items-center justify-between">
        <Link href={isSupplierOnly ? '/supplier' : '/'} className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
            <Boxes className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-[#F3F4F6] leading-none">
              {t.brand}
            </div>
            <div className="text-[10px] text-[#6B7280] mt-0.5">{t.brandSub}</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 rounded text-[#9CA3AF] hover:text-[#F3F4F6]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors ${
                active
                  ? 'bg-[#1C202E] text-[#F3F4F6] border border-[#2A3044]'
                  : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#171A26] border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-400' : 'text-[#6B7280]'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#1E2230] space-y-2.5">
        <div className="px-2.5 py-2 rounded-md bg-[#151822] border border-[#1E2230] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#F3F4F6] truncate font-mono">
              {user.username}
            </div>
            <div className="text-[11px] text-indigo-400 mt-0.5">{roleLabel}</div>
          </div>
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              user.isAdmin ? 'bg-indigo-400' : 'bg-sky-400'
            }`}
          />
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.replace('/login');
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-md border border-[#252A3B] bg-[#151822] hover:bg-[#1C202E] text-xs font-medium text-[#9CA3AF] hover:text-[#F3F4F6] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          {t.nav.logout}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0E1017] flex">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 sticky top-0 z-30 border-b border-[#1E2230] bg-[#0E1017]/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-[#252A3B] bg-[#151822] text-[#9CA3AF] hover:text-[#F3F4F6]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
