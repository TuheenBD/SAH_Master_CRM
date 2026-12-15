'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeId =
  | 'arielmc-erp'
  | 'royal-blue'
  | 'hydrangea'
  | 'california-beaches'
  | 'mossy-hollow'
  | 'ink-wash'
  | 'fresh-peach'
  | 'stormy-morning';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  palette: string[];
  description: string;
  isPreferred?: boolean;
}

export const THEMES: ThemeOption[] = [
  {
    id: 'arielmc-erp',
    name: 'Heritage Leather & Sand (Signature)',
    palette: ['#1F3A2E', '#C8A96A', '#172D24', '#FAF9F5'],
    description: 'ArielMC™ Staff Portal & ERP Default: Forest Pine (#1F3A2E) & Imperial Gold (#C8A96A)',
    isPreferred: true,
  },
  {
    id: 'royal-blue',
    name: 'Royal Blue',
    palette: ['#0B132B', '#4169E1', '#60A5FA', '#EFF6FF'],
    description: 'Royal Navy Blue, Cobalt & Azure Highlights',
  },
  {
    id: 'hydrangea',
    name: 'Hydrangea',
    palette: ['#230C2E', '#9D42B5', '#FF9CE9', '#FDF2F8'],
    description: 'Hydrangea Plum, Blush Orchid & Soft Rose',
  },
  {
    id: 'california-beaches',
    name: 'California Beaches',
    palette: ['#14232C', '#66C4FF', '#FFC067', '#EBF7FF'],
    description: 'Deep Ocean Teal, Surf Cyan & Warm Sand',
  },
  {
    id: 'mossy-hollow',
    name: 'Mossy Hollow',
    palette: ['#282B1B', '#D4DE95', '#46532B', '#F4F7EB'],
    description: 'Forest Canopy Olive, Sage & Chartreuse Moss',
  },
  {
    id: 'ink-wash',
    name: 'Ink Wash',
    palette: ['#24272A', '#56687A', '#FFFFE3', '#F2F4F7'],
    description: 'Sumi-e Charcoal Slate, Fog Blue & Ivory',
  },
  {
    id: 'fresh-peach',
    name: 'Fresh Peach',
    palette: ['#2A1D1A', '#E39A7B', '#FFD3AC', '#FFF3EB'],
    description: 'Espresso Terracotta, Peach Blush & Copper',
  },
  {
    id: 'stormy-morning',
    name: 'Stormy Morning',
    palette: ['#1E2730', '#547494', '#88BDF2', '#EBF4FC'],
    description: 'Storm Steel Slate, Oceanic Mist & Sky Blue',
  },
];

export type AppearanceMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  currentTheme: ThemeId;
  setTheme: (id: ThemeId) => void;
  appearanceMode: AppearanceMode;
  setAppearanceMode: (m: AppearanceMode) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  currentTheme: 'arielmc-erp',
  setTheme: () => {},
  appearanceMode: 'light',
  setAppearanceMode: () => {},
});

const SHARED_THEME_COOKIE = 'arielmc_shared_theme';
const SHARED_MODE_COOKIE = 'arielmc_shared_mode';

function toMasterTheme(shared: string | null | undefined): ThemeId | null {
  if (!shared) return null;
  if (shared === 'crm-green' || shared === 'executive-dark') return 'arielmc-erp';
  return THEMES.some((t) => t.id === shared) ? (shared as ThemeId) : null;
}

function toSharedTheme(id: ThemeId): string {
  if (id === 'arielmc-erp') return 'crm-green';
  return id;
}

function readSharedThemeCookie(): ThemeId | null {
  if (typeof document === 'undefined') return null;
  const parts = document.cookie ? document.cookie.split('; ') : [];
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    if (part.slice(0, idx).trim() === SHARED_THEME_COOKIE) {
      try {
        return toMasterTheme(decodeURIComponent(part.slice(idx + 1).trim()));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function writeSharedThemeCookie(id: ThemeId): void {
  if (typeof document === 'undefined') return;
  const shared = toSharedTheme(id);
  const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  const isArielmc = host === 'arielmc.com' || host.endsWith('.arielmc.com');
  const attrs = [
    `${SHARED_THEME_COOKIE}=${encodeURIComponent(shared)}`,
    'path=/',
    'max-age=31536000',
    'SameSite=Lax',
  ];
  if (isArielmc) attrs.push('domain=.arielmc.com', 'Secure');
  else if (typeof window !== 'undefined' && window.location.protocol === 'https:') attrs.push('Secure');
  document.cookie = attrs.join('; ');
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [currentTheme, setCurrentTheme] = useState<ThemeId>('arielmc-erp');
  const [appearanceMode, setAppearanceModeState] = useState<AppearanceMode>('light');

  const applyModeDom = (mode: AppearanceMode, writeCookie = false) => {
    if (typeof document === 'undefined') return;
    const eff =
      mode === 'dark' || mode === 'light'
        ? mode
        : typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    document.documentElement.setAttribute('data-mode', eff);
    document.documentElement.classList.toggle('dark', eff === 'dark');
    document.documentElement.style.colorScheme = eff;
    try { localStorage.setItem('arielmc_crm_mode', mode); } catch {}
    if (writeCookie) {
      const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
      const isArielmc = host === 'arielmc.com' || host.endsWith('.arielmc.com');
      const attrs = [`${SHARED_MODE_COOKIE}=${encodeURIComponent(mode)}`, 'path=/', 'max-age=31536000', 'SameSite=Lax'];
      if (isArielmc) attrs.push('domain=.arielmc.com', 'Secure');
      else if (typeof window !== 'undefined' && window.location.protocol === 'https:') attrs.push('Secure');
      document.cookie = attrs.join('; ');
    }
  };

  useEffect(() => {
    const applyResolved = () => {
      const fromCookie = readSharedThemeCookie();
      if (fromCookie) {
        setCurrentTheme(fromCookie);
        localStorage.setItem('master_crm_theme', fromCookie);
        document.documentElement.setAttribute('data-theme', fromCookie);
      } else {
        const saved = localStorage.getItem('master_crm_theme') as ThemeId;
        if (saved && THEMES.some((t) => t.id === saved)) {
          setCurrentTheme(saved);
          document.documentElement.setAttribute('data-theme', saved);
        } else {
          setCurrentTheme('arielmc-erp');
          document.documentElement.setAttribute('data-theme', 'arielmc-erp');
        }
      }
      const parts = document.cookie ? document.cookie.split('; ') : [];
      let cookieMode: AppearanceMode | null = null;
      for (const p of parts) {
        const eq = p.indexOf('=');
        if (eq > 0 && p.slice(0, eq).trim() === SHARED_MODE_COOKIE) {
          const val = decodeURIComponent(p.slice(eq + 1).trim());
          if (val === 'light' || val === 'dark' || val === 'system') cookieMode = val;
        }
      }
      const resolvedMode = cookieMode || (localStorage.getItem('arielmc_crm_mode') as AppearanceMode) || 'light';
      setAppearanceModeState(resolvedMode);
      applyModeDom(resolvedMode, false);
    };
    applyResolved();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') applyResolved();
    };
    window.addEventListener('focus', applyResolved);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', applyResolved);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const setTheme = (id: ThemeId) => {
    setCurrentTheme(id);
    localStorage.setItem('master_crm_theme', id);
    document.documentElement.setAttribute('data-theme', id);
    writeSharedThemeCookie(id);
  };

  const setAppearanceMode = (m: AppearanceMode) => {
    setAppearanceModeState(m);
    applyModeDom(m, true);
  };

  return (
    <ThemeContext.Provider value={{ currentTheme, setTheme, appearanceMode, setAppearanceMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
