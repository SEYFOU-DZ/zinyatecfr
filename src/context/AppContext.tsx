'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, User } from '@/lib/api';
import { Lang, translations } from '@/lib/i18n';

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof translations)[Lang];
  isRtl: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [lang, setLangState] = useState<Lang>('ar');

  useEffect(() => {
    const saved = localStorage.getItem('zinyatec_lang') as Lang | null;
    if (saved && (saved === 'ar' || saved === 'fr' || saved === 'en')) {
      setLangState(saved);
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('zinyatec_lang', lang);
  }, [lang]);

  const setLang = (nextLang: Lang) => {
    setLangState(nextLang);
  };

  const refreshUser = useCallback(async () => {
    try {
      setAuthLoading(true);
      const res = await apiFetch<{ success: boolean; user: User }>('/auth/me');
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' }, false);
    } catch {
      // ignore
    } finally {
      setUser(null);
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        lang,
        setLang,
        t: translations[lang],
        isRtl: lang === 'ar',
        refreshUser,
        logout,
        setUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
