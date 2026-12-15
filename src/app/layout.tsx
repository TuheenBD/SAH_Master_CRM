import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import SoundAndGlassProvider from '@/components/SoundAndGlassProvider';
import { ThemeProvider } from '@/lib/theme';
import AuthGuard from '@/components/auth/AuthGuard';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1F3A2E' },
    { media: '(prefers-color-scheme: dark)', color: '#08130E' },
  ],
};

export const metadata: Metadata = {
  title: 'Master CRM | Founder Executive Vault',
  description: 'Master CRM (Founder Only · tuheen@arielmc.com) — Bizman, Adpro, Linda Resort & ArielMC',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'Master CRM',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/icons/crm-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/crm-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/icons/crm-192.png',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { url: '/icons/crm-180.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

const MODE_AND_PWA_INIT = `(function(){try{var d=document.documentElement;var ct=(document.cookie.match(/(?:^|; )arielmc_shared_theme=([^;]+)/)||[])[1];var stheme=ct?decodeURIComponent(ct):localStorage.getItem('master_crm_theme');if(stheme==='crm-green'||stheme==='executive-dark'||!stheme){stheme='arielmc-erp';}d.setAttribute('data-theme',stheme);var cm=(document.cookie.match(/(?:^|; )arielmc_shared_mode=([^;]+)/)||[])[1];var sm=localStorage.getItem('arielmc_crm_mode');var mode=(cm&&decodeURIComponent(cm))||sm||'system';var eff=(mode==='dark'||mode==='light')?mode:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');d.setAttribute('data-mode',eff);d.classList.toggle('dark',eff==='dark');d.style.colorScheme=eff;var st=Boolean(window.navigator&&window.navigator.standalone)||(window.matchMedia&&(window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches));if(st){var lk=sessionStorage.getItem('arielmc_mcrm_locked_v1');if(!lk||lk==='1'){d.dataset.pwaLocked='1';sessionStorage.setItem('arielmc_mcrm_locked_v1','1');}}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MODE_AND_PWA_INIT }} />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className="min-h-screen antialiased selection:bg-emerald-600 selection:text-white bg-[var(--main-bg)] text-[var(--main-text)]">
        <ThemeProvider>
          <ServiceWorkerRegistrar />
          <SoundAndGlassProvider />
          <AuthGuard>
            <div data-crm-shell="1" className="min-h-screen w-full flex flex-col lg:flex-row max-w-[100vw] overflow-x-clip">
              {/* Left Side Panel (Dark Theme Tone) - Hidden in Print */}
              <div className="print:hidden">
                <Suspense fallback={<div className="w-64 border-r border-[#2C5240] bg-[#1F3A2E]" />}>
                  <Sidebar />
                </Suspense>
              </div>

              {/* Main Content Area (Offset by sidebar width on desktop) */}
              <div className="flex-1 w-full min-w-0 flex flex-col lg:pl-64 print:pl-0 print:m-0 bg-[var(--main-bg)] print:bg-white overflow-x-clip">
                {/* Sticky Top Header Panel (Dark Theme Tone) - Hidden in Print */}
                <div className="print:hidden w-full">
                  <Suspense fallback={<div className="h-16 border-b border-[#2C5240] bg-[#1F3A2E]" />}>
                    <Header />
                  </Suspense>
                </div>

                {/* Page Body (Light Theme Canvas with White Cards) */}
                <main className="flex-1 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 print:p-0 print:m-0 print:max-w-none max-w-7xl w-full mx-auto bg-[var(--main-bg)] print:bg-white">
                  <Suspense fallback={<div className="flex justify-center py-20 text-[#6B7269] text-sm">Loading Executive Console...</div>}>
                    {children}
                  </Suspense>
                </main>
              </div>
            </div>
          </AuthGuard>
        </ThemeProvider>
      </body>
    </html>
  );
}
