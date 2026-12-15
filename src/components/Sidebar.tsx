'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { 
  Building2, 
  Tv2, 
  Globe2, 
  Layers, 
  Users, 
  DollarSign, 
  BookOpenCheck, 
  Send, 
  CalendarDays, 
  FileEdit, 
  BarChart3, 
  Contact, 
  Wallet, 
  FileSpreadsheet, 
  FolderKanban, 
  Menu,
  X,
  Lock,
  LogOut,
  Sun,
  ArrowUpRight,
  BellRing
} from 'lucide-react';
import { CompanyCode, COMPANIES } from '@/lib/types';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeCompany = (searchParams.get('company') as CompanyCode) || 'CONSOLIDATED';
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleToggle = () => setMobileOpen(prev => !prev);
    const handleClose = () => setMobileOpen(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('toggle-mobile-sidebar', handleToggle);
    window.addEventListener('close-mobile-sidebar', handleClose);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('toggle-mobile-sidebar', handleToggle);
      window.removeEventListener('close-mobile-sidebar', handleClose);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const currentMeta = COMPANIES[activeCompany] || COMPANIES.CONSOLIDATED;

  const menuSections = [
    {
      title: 'CORE CRM & ASSETS',
      items: [
        { label: 'Executive Dashboard', href: '/', icon: BarChart3 },
        { label: 'Master Contacts', href: '/contacts', icon: Contact },
        { label: 'Leads & Pipeline', href: '/leads', icon: Users },
        { label: 'Document Center', href: '/documents', icon: FolderKanban },
        { label: 'Inventory & Catalog', href: '/inventory', icon: Tv2 },
      ],
    },
    {
      title: 'FINANCE & COMMERCE',
      items: [
        { label: 'Deal Expenses', href: '/expenses', icon: DollarSign },
        { label: 'Corporate Accounting', href: '/finance', icon: BookOpenCheck },
        { label: 'Personal Finance Vault', href: '/personal-finance', icon: Wallet },
        { label: 'Executive Reports', href: '/reports', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'PRODUCTIVITY & AUTOMATION',
      items: [
        { label: 'Email Drips', href: '/automations', icon: Send },
        { label: 'Calendar & Tasks', href: '/calendar', icon: CalendarDays },
        { label: 'Executive Scratchpad', href: '/scratchpad', icon: FileEdit },
      ],
    },
    {
      title: 'RENEWABLE ENERGY (EPC)',
      items: [
        { label: 'Solar Technical Hub', href: 'https://energy.arielmc.com/crm', icon: Sun, isExternal: true },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div 
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Persistent Left Sidebar: Responsive Drawer + Desktop Rail */}
      <aside
        aria-label="Master CRM Navigation"
        className={`
        fixed inset-y-0 left-0 z-50 w-64 border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-white flex flex-col transition-transform duration-200 ease-in-out shadow-2xl h-dvh overflow-hidden
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}
        style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex flex-col h-full min-h-0 overflow-hidden">
          {/* Top Section: Brand Header & Active Context */}
          <div className="shrink-0">
            {/* Brand Header */}
            <div className="p-3 pb-2 border-b border-[var(--sidebar-border)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg overflow-hidden border border-[#C8A96A]/60 bg-[#0A1628] shadow-md flex items-center justify-center shrink-0 p-0.5">
                    <img src="/logos/master-crm-icon.png" alt="Master CRM" width={32} height={32} className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <div className="font-extrabold text-xs text-white tracking-tight flex items-center gap-1.5">
                      <span>PERSONAL</span>
                      <span className="text-[var(--sidebar-active-text)] font-extrabold">CRM</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--sidebar-active-text)]" aria-hidden="true" />
                    </div>
                    <div className="text-[11px] text-[#C8A96A] font-serif tracking-wide uppercase font-semibold">Syed Akramul Hassan</div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[var(--sidebar-border)] px-1.5 py-0.5 text-[11px] font-mono text-[var(--sidebar-active-text)] font-bold">
                    OS
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close Menu"
                    className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[var(--sidebar-muted)] hover:text-white hover:bg-[var(--sidebar-hover)]"
                    title="Close Menu"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Selected Active Entity Box with Official Brand Logo */}
              <div className="mt-2 rounded-xl bg-[var(--sidebar-box-bg)] border border-[var(--sidebar-border)] p-2 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--sidebar-muted)]">
                  <span>Active Context</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--sidebar-active-text)]" aria-hidden="true" />
                </div>

                {/* Line 1: Brand Logos Row (Centered with No Overlap) */}
                <div className="flex items-center justify-center pt-0.5 min-h-[32px]">
                  {activeCompany === 'ARIELMC' && (
                    <div data-brand-badge="white" className="h-8 w-16 rounded-lg overflow-hidden border border-[var(--sidebar-border)] bg-white p-0.5 flex items-center justify-center shadow">
                      <img src="/logos/arielmc-logo.png" alt="ArielMC" className="max-h-7 w-auto object-contain" />
                    </div>
                  )}

                  {activeCompany === 'BIZMAN' && (
                    <div className="h-8 w-8 rounded-lg overflow-hidden border border-[var(--sidebar-border)] bg-[#0D3B29] p-0.5 flex items-center justify-center shadow">
                      <img src="/logos/bizman-logo.jpg" alt="Bizman Media" className="h-full w-full object-contain" />
                    </div>
                  )}

                  {activeCompany === 'LINDA' && (
                    <div className="h-8 px-3 rounded-lg overflow-hidden border border-[var(--sidebar-border)] bg-[#112717] flex items-center justify-center shadow">
                      <img src="/logos/linda-logo.png" alt="Linda Resort" className="h-6 w-auto object-contain" />
                    </div>
                  )}

                  {activeCompany === 'ARIEL_ENERGY' && (
                    <div className="h-8 px-2.5 rounded-lg overflow-hidden border border-[var(--sidebar-border)] bg-white p-0.5 flex items-center justify-center shadow">
                      <img src="/logos/ariel-energy-logo.png" alt="Ariel Renewable Energy" className="h-6 w-auto object-contain" />
                    </div>
                  )}

                  {activeCompany === 'CONSOLIDATED' && (
                    <div className="flex items-center gap-1.5">
                      <div data-brand-badge="white" className="h-7 w-9 rounded-md overflow-hidden border border-[var(--sidebar-border)] bg-white p-0.5 shadow flex items-center justify-center">
                        <img src="/logos/arielmc-logo.png" alt="ArielMC" className="max-h-5 w-auto object-contain" />
                      </div>
                      <div className="h-7 w-7 rounded-md overflow-hidden border border-[var(--sidebar-border)] bg-white p-0.5 shadow flex items-center justify-center" title="Ariel Renewable Energy">
                        <img src="/logos/ariel-energy-icon.png" alt="Ariel Renewable Energy" className="h-5 w-5 object-contain" />
                      </div>
                      <div className="h-7 w-7 rounded-md overflow-hidden border border-[var(--sidebar-border)] bg-[#0D3B29] p-0.5 shadow flex items-center justify-center">
                        <img src="/logos/bizman-logo.jpg" alt="Bizman" className="h-full w-full object-contain" />
                      </div>
                      <div className="h-7 px-1.5 rounded-md overflow-hidden border border-[var(--sidebar-border)] bg-[#112717] shadow flex items-center justify-center">
                        <img src="/logos/linda-logo.png" alt="Linda Resort" className="h-[18px] w-auto object-contain" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Line 2 (Under the Logos): Role & Currency Badge - Center Aligned */}
                <div className="border-t border-[var(--sidebar-border)]/60 pt-1.5 flex items-center justify-center gap-1.5 text-center">
                  <span className="text-[11px] font-bold text-[var(--sidebar-active-text)] tracking-wide">
                    {currentMeta.role}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-[var(--sidebar-active-text)] opacity-60" aria-hidden="true" />
                  <span className="font-mono text-[11px] font-bold text-[var(--sidebar-active-text)] bg-[var(--sidebar-hover)] px-1.5 py-0.5 rounded border border-[var(--sidebar-border)]">
                    {currentMeta.currency}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Links (Scrollable middle region so short viewports & 200% zoom never clip Sign Out) */}
          <nav aria-label="Primary Sections" className="flex-1 min-h-0 overflow-y-auto px-2.5 py-2.5 space-y-3">
            {menuSections.map((section, sIdx) => (
              <div key={sIdx} className="space-y-0.5">
                <div className="px-2.5 text-[11px] font-black uppercase tracking-wider text-[#C8A96A] mb-1 flex items-center gap-1.5">
                  <span className="h-1 w-1.5 rounded-full bg-[#C8A96A] shrink-0 opacity-80" aria-hidden="true" />
                  <span>{section.title}</span>
                </div>

                  <div className="space-y-0.5">
                    {section.items.map((item: any) => {
                      if (item.isExternal) {
                        return (
                          <a
                            key={item.href}
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-between rounded-lg px-2.5 min-h-[44px] lg:min-h-0 lg:py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-950/40 hover:text-emerald-300 transition-all border border-emerald-500/20"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <item.icon className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                              <span className="truncate">{item.label}</span>
                            </div>
                            <ArrowUpRight className="h-3 w-3 shrink-0 opacity-70" />
                          </a>
                        );
                      }

                      const isActive = pathname === item.href;
                      const fullHref = `${item.href}?company=${activeCompany}`;
                      return (
                        <Link
                          key={item.href}
                          href={fullHref}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center gap-2.5 rounded-lg px-2.5 min-h-[44px] lg:min-h-0 lg:py-1.5 text-xs font-semibold transition-all ${
                            isActive
                              ? 'bg-[var(--sidebar-hover)] text-[var(--sidebar-active-text)] border-l-4 border-l-[var(--sidebar-active-text)] shadow-inner'
                              : 'text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white'
                          }`}
                        >
                          <item.icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[var(--sidebar-active-text)]' : 'text-[var(--sidebar-muted)]'}`} />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
          </nav>

          {/* User Profile Footer (Always Docked at Bottom) */}
          <div
            className="shrink-0 p-2.5 border-t border-[var(--sidebar-border)] bg-[var(--sidebar-box-bg)] space-y-2"
            style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
          >
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                window.dispatchEvent(new CustomEvent('open-push-notifications'));
              }}
              className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border border-[#C8A96A]/45 bg-[#C8A96A]/15 hover:bg-[#C8A96A]/25 text-[#F2DCAB] flex items-center justify-center gap-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <BellRing className="h-4 w-4 text-[#C8A96A]" />
              <span>Security &amp; Push Alerts</span>
            </button>
            <div className="flex items-center gap-2 rounded-lg p-1.5 bg-[var(--sidebar-bg)] border border-[var(--sidebar-border)]">
              <div className="h-8 w-8 rounded-full overflow-hidden border border-[#C8A96A]/80 bg-[#0A1628] shadow-sm flex items-center justify-center shrink-0">
                <img src="/logos/master-crm-icon.png" alt="Syed Akramul Hassan" className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-white truncate">Syed Akramul Hassan</div>
                <div className="text-[9.5px] text-[var(--sidebar-active-text)] truncate flex items-center gap-1 font-semibold">
                  <span className="h-1 w-1 rounded-full bg-[var(--sidebar-active-text)] inline-block" />
                  <span>Owner & Director</span>
                </div>
              </div>

              {/* Quick Sign Out / Lock Button */}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  window.dispatchEvent(new CustomEvent('lock-crm-vault'));
                }}
                title="Sign Out & Lock Executive Vault"
                className="min-h-[44px] px-2.5 py-1.5 rounded-lg border border-rose-800/70 bg-rose-950/50 hover:bg-rose-900/70 text-rose-200 flex items-center gap-1.5 text-xs font-bold transition-colors shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
