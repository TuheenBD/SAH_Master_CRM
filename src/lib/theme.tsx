'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeId = 
  | 'arielmc-erp'
  | 'royal-blue'
  | 'hydrangea'
  | 'executive-dark'
  | 'ink-wash'
  | 'fresh-peach'
  | 'stormy-morning'
  | 'california-beaches'
  | 'mossy-hollow';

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
    name: 'ArielMC ERP (Signature)',
    palette: ['#1F3A2E', '#C8A96A', '#2C5240', '#0A1A2F'],
    description: 'Official ArielMC ERP: Forest Pine Green (#1F3A2E) & Imperial Gold (#C8A96A)',
    isPreferred: true,
  },
  {
    id: 'royal-blue',
    name: 'Royal Blue',
    palette: ['#0F2B5C', '#38BDF8', '#1E3A8A', '#EFF6FF'],
    description: 'Royal Navy Blue & Azure Highlights',
  },
  {
    id: 'hydrangea',
    name: 'Hydrangea',
    palette: ['#27184A', '#C084FC', '#4C1D95', '#FAF5FF'],
    description: 'Hydrangea Indigo, Soft Blush & Violet',
  },
  {
    id: 'ink-wash',
    name: 'Ink Wash',
    palette: ['#4A4A4A', '#CBCBCB', '#FFFFE3', '#6D8196'],
    description: 'Minimalist Japanese sumi-e slate, ivory & fog blue',
  },
  {
    id: 'fresh-peach',
    name: 'Fresh Peach',
    palette: ['#FFD3AC', '#FFB5AB', '#E39A7B', '#DBB06B'],
    description: 'Warm terracotta, soft peach blush & antique gold',
  },
  {
    id: 'stormy-morning',
    name: 'Stormy Morning',
    palette: ['#384959', '#6A89A7', '#88BDF2', '#BDDDFC'],
    description: 'Atmospheric steel blue, azure mist & deep oceanic storm',
  },
  {
    id: 'california-beaches',
    name: 'California Beaches',
    palette: ['#FFC067', '#66F4FF', '#66C4FF', '#7D99AA'],
    description: 'Sun-drenched golden sand, turquoise surf & pacific blue',
  },
  {
    id: 'mossy-hollow',
    name: 'Mossy Hollow',
    palette: ['#3D4127', '#636B2F', '#BAC095', '#D4DE95'],
    description: 'Deep forest foliage, organic olive & pale chartreuse sage',
  },
  {
    id: 'executive-dark',
    name: 'Executive Obsidian',
    palette: ['#0f172a', '#1e293b', '#6366f1', '#10b981'],
    description: 'Ultra-dark slate with indigo and emerald accents',
  },
];

interface ThemeContextType {
  currentTheme: ThemeId;
  setTheme: (id: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  currentTheme: 'arielmc-erp',
  setTheme: () => {},
});

const SHARED_THEME_COOKIE = 'arielmc_shared_theme';

function toMasterTheme(shared: string | null | undefined): ThemeId | null {
  if (!shared) return null;
  if (shared === 'crm-green') return 'arielmc-erp';
  return THEMES.some((t) => t.id === shared) ? (shared as ThemeId) : null;
}

function toSharedTheme(id: ThemeId): string {
  if (id === 'arielmc-erp' || id === 'executive-dark') return 'crm-green';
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

  useEffect(() => {
    const applyResolved = () => {
      const fromCookie = readSharedThemeCookie();
      if (fromCookie) {
        setCurrentTheme(fromCookie);
        localStorage.setItem('master_crm_theme', fromCookie);
        document.documentElement.setAttribute('data-theme', fromCookie);
        return;
      }
      const saved = localStorage.getItem('master_crm_theme') as ThemeId;
      if (saved && THEMES.some((t) => t.id === saved)) {
        setCurrentTheme(saved);
        document.documentElement.setAttribute('data-theme', saved);
      } else {
        setCurrentTheme('arielmc-erp');
        document.documentElement.setAttribute('data-theme', 'arielmc-erp');
      }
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

  return (
    <ThemeContext.Provider value={{ currentTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
