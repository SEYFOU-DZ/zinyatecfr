'use client';

import { useApp } from '@/context/AppContext';
import { Lang } from '@/lib/i18n';

export default function LanguageSwitcher() {
  const { lang, setLang } = useApp();

  const langs: { code: Lang; label: string }[] = [
    { code: 'ar', label: 'AR' },
    { code: 'fr', label: 'FR' },
    { code: 'en', label: 'EN' },
  ];

  return (
    <div className="inline-flex items-center rounded-md border border-[#252A3B] bg-[#151822] p-0.5 text-xs font-medium">
      {langs.map((item) => {
        const active = lang === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLang(item.code)}
            className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
              active
                ? 'bg-indigo-600 text-white'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
