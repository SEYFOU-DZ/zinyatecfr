import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/context/AppContext';

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-arabic',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  title: {
    default: 'zinyatec — إدارة الطلبيات والمخزون والموردين',
    template: '%s | zinyatec',
  },
  description:
    'منصة zinyatec لإدارة المخزون، الموردين، رفع الطلبيات وتكامل الشحن مع تتبع المبيعات والأرباح بدقة.',
  applicationName: 'zinyatec',
  keywords: ['zinyatec', 'إدارة المخزون', 'الموردين', 'رفع الطلبيات', 'التوصيل', 'fulfillment'],
  openGraph: {
    title: 'zinyatec — إدارة الطلبيات والمخزون والموردين',
    description:
      'منصة zinyatec لإدارة المخزون، الموردين، رفع الطلبيات وتكامل الشحن مع تتبع المبيعات والأرباح.',
    siteName: 'zinyatec',
    type: 'website',
    locale: 'ar_DZ',
  },
  robots: {
    index: false,
    follow: false,
  },
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmArabic.variable} ${jakarta.variable} ${jetbrains.variable} h-full antialiased dark`}
    >
      <body className="min-h-full bg-[#0E1017] text-[#F3F4F6] selection:bg-indigo-500/25 selection:text-indigo-200">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
