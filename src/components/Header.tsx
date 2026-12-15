'use client';

import React, { useState, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Search, 
  Bell, 
  Plus, 
  Building2, 
  Tv2, 
  Globe2, 
  Layers, 
  FileText, 
  Receipt, 
  Users, 
  UserPlus,
  Wallet,
  ChevronDown,
  Palette,
  Check,
  Palmtree,
  FolderPlus,
  FolderKanban,
  Volume2,
  VolumeX,
  Menu,
  Lock,
  Clock,
  AlertTriangle,
  Calendar,
  ExternalLink,
  BellRing,
  X,
  Sun,
  Moon
} from 'lucide-react';
import { CompanyCode, COMPANIES, formatEntityLabel, isRenewalDue, getDaysUntilExpiration, DocumentRecord } from '@/lib/types';
import { INITIAL_DOCUMENTS } from '@/lib/mock-data/documents';
import { useTheme, THEMES } from '@/lib/theme';
import { isAudioEnabled, toggleAudioEnabled } from '@/lib/sound';
import { PushNotificationManager } from '@/components/PushNotificationManager';
import { PasskeyManager } from '@/components/PasskeyManager';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeCompany = (searchParams.get('company') as CompanyCode) || 'CONSOLIDATED';
  const meta = COMPANIES[activeCompany] || COMPANIES.CONSOLIDATED;

  const { currentTheme, setTheme, appearanceMode, setAppearanceMode } = useTheme();
  const isDarkMode = appearanceMode === 'dark';

  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [pushModalOpen, setPushModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [pendingTasks, setPendingTasks] = useState<any[]>([]);
  const [expiringDocs, setExpiringDocs] = useState<{ id: string; title: string; companyCode: string; daysLeft: number; expiryDate: string }[]>([]);

  useEffect(() => {
    setSoundEnabled(isAudioEnabled());
    const onSoundChange = (e: Event) => {
      const custom = e as CustomEvent<{ enabled: boolean }>;
      if (custom.detail !== undefined) {
        setSoundEnabled(custom.detail.enabled);
      }
    };
    window.addEventListener('sound-toggle-change', onSoundChange);
    const onOpenPush = () => {
      setNotificationOpen(false);
      setPushModalOpen(true);
    };
    window.addEventListener('open-push-notifications', onOpenPush);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuickActionOpen(false);
        setThemeDropdownOpen(false);
        setNotificationOpen(false);
        setPushModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    if (window.location.hash === '#notifications') {
      setPushModalOpen(true);
    }
    return () => {
      window.removeEventListener('sound-toggle-change', onSoundChange);
      window.removeEventListener('open-push-notifications', onOpenPush);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Sync Pending Tasks count and Expiring Documents (30-day renewal threshold)
  useEffect(() => {
    const updateNotifications = () => {
      // 1. Pending Tasks
      try {
        const storedTasks = localStorage.getItem('sah_master_crm_tasks_v3') || localStorage.getItem('sah_master_crm_tasks');
        if (storedTasks) {
          const parsed = JSON.parse(storedTasks);
          if (Array.isArray(parsed)) {
            const pending = parsed.filter((t: any) => t.status === 'PENDING');
            setPendingTasks(pending);
          } else {
            setPendingTasks([]);
          }
        } else {
          setPendingTasks([]);
        }
      } catch (e) {
        setPendingTasks([]);
      }

      // 2. Expiring Documents (Within 30 Days)
      try {
        let docs: DocumentRecord[] = INITIAL_DOCUMENTS;
        const storedDocs = localStorage.getItem('sah_master_crm_documents_v2');
        if (storedDocs) {
          const parsed = JSON.parse(storedDocs);
          if (Array.isArray(parsed) && parsed.length > 0) {
            docs = parsed;
          }
        }

        const dueList = docs
          .filter(d => isRenewalDue(d.expiryDate))
          .map(d => ({
            id: d.id,
            title: d.title,
            companyCode: d.companyCode,
            daysLeft: getDaysUntilExpiration(d.expiryDate) ?? 0,
            expiryDate: d.expiryDate ?? ''
          }))
          .sort((a, b) => a.daysLeft - b.daysLeft);

        setExpiringDocs(dueList);
      } catch (e) {
        setExpiringDocs([]);
      }
    };

    updateNotifications();
    window.addEventListener('storage', updateNotifications);
    window.addEventListener('calendar-tasks-updated', updateNotifications);
    window.addEventListener('documents-updated', updateNotifications);
    return () => {
      window.removeEventListener('storage', updateNotifications);
      window.removeEventListener('calendar-tasks-updated', updateNotifications);
      window.removeEventListener('documents-updated', updateNotifications);
    };
  }, []);

  const totalAlertsCount = pendingTasks.length + expiringDocs.length;

  const switchCompany = (code: CompanyCode) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('company', code);
    router.push(`${pathname}?${params.toString()}`);
  };

  const getPageTitle = () => {
    switch (pathname) {
      case '/': return 'Executive Master';
      case '/contacts': return 'Master Contacts';
      case '/leads': return 'Leads & Pipelines';
      case '/documents': return 'Document Center';
      case '/inventory': return 'Inventory & Catalog';
      case '/expenses': return 'Deal Expenses';
      case '/finance': return 'Accounting & P&L';
      case '/personal-finance': return 'Personal Finance';
      case '/reports': return 'Executive Reports';
      case '/automations': return 'Email Drips';
      case '/calendar': return 'Calendar & Tasks';
      case '/scratchpad': return 'Executive Scratchpad';
      default: return 'Console';
    }
  };

  const activeThemeMeta = THEMES.find(t => t.id === currentTheme) || THEMES[0];

  return (
    <header
      className="sticky top-0 z-40 border-b border-[var(--header-border)] bg-[var(--header-bg)] text-[var(--header-text)] shadow-md w-full"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="flex flex-wrap 2xl:flex-nowrap md:min-h-16 items-center justify-between px-3 sm:px-6 lg:px-8 py-2 gap-2.5 w-full max-w-full">
        {/* Row 1 on Mobile / Left on Desktop: Hamburger + Breadcrumb / Page Title */}
        <div className="order-1 flex items-center justify-between md:justify-start gap-2.5 w-full md:w-auto shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile Hamburger Toggle Button */}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('toggle-mobile-sidebar'))}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-[var(--header-border)] bg-[var(--sidebar-box-bg)] hover:bg-[var(--sidebar-hover)] text-white shadow-sm shrink-0"
              title="Open Navigation Menu"
              aria-label="Open Navigation Menu"
            >
              <Menu className="h-5 w-5 text-[var(--header-accent)]" />
            </button>

            {/* Active Entity Logo */}
            {activeCompany === 'ARIELMC' && (
              <div data-brand-badge="white" className="h-8 w-11 rounded-lg overflow-hidden border border-[var(--header-border)] bg-white p-0.5 shadow flex items-center justify-center shrink-0">
                <img src="/logos/arielmc-logo.png" alt="ArielMC" className="max-h-7 w-auto object-contain" />
              </div>
            )}
            {activeCompany === 'ARIEL_ENERGY' && (
              <div className="h-8 w-8 rounded-lg overflow-hidden border border-[var(--header-border)] bg-[#0D3B29] p-0.5 shadow flex items-center justify-center shrink-0">
                <img src="/logos/ariel-energy-icon.png" alt="Ariel Energy" className="h-full w-full object-contain" />
              </div>
            )}
            {activeCompany === 'BIZMAN' && (
              <div className="h-8 w-8 rounded-lg overflow-hidden border border-[var(--header-border)] bg-[#0D3B29] p-0.5 shadow flex items-center justify-center shrink-0">
                <img src="/logos/bizman-logo.jpg" alt="Bizman Media" className="h-full w-full object-contain" />
              </div>
            )}
            {activeCompany === 'LINDA' && (
              <div className="h-8 px-2 rounded-lg overflow-hidden border border-[var(--header-border)] bg-[#112717] shadow flex items-center justify-center shrink-0">
                <img src="/logos/linda-logo.png" alt="Linda Resort" className="h-6 w-auto object-contain" />
              </div>
            )}
            {activeCompany === 'CONSOLIDATED' && (
              <div className="h-8 w-8 rounded-xl overflow-hidden border border-[#C8A96A]/60 bg-[#0A1628] shadow flex items-center justify-center shrink-0 p-0.5">
                <img src="/logos/master-crm-icon.png" alt="Master CRM" className="h-full w-full object-contain" />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] text-[var(--header-sub)] font-mono tracking-wider truncate">
                <span className="normal-case font-bold">
                  {meta.code === 'CONSOLIDATED' ? 'Group' : formatEntityLabel(meta.code)}
                </span>
                <span>/</span>
                <span className="text-[var(--header-accent)] font-bold uppercase">{getPageTitle()}</span>
              </div>
              <h1 className="text-xs sm:text-base font-extrabold text-white tracking-tight leading-tight truncate">
                {getPageTitle()}
              </h1>
            </div>
          </div>

          {/* Mobile Right Actions: Bell + Theme + Quick Lead + Mode + Sound (Hidden on Desktop) */}
          <div className="flex md:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setNotificationOpen((prev) => !prev)}
              className="min-w-[44px] min-h-[44px] relative flex items-center justify-center rounded-lg border border-[var(--header-border)] bg-[var(--sidebar-box-bg)] text-[var(--header-sub)]"
              aria-label={totalAlertsCount > 0 ? `${totalAlertsCount} active notifications` : 'Notifications'}
              aria-expanded={notificationOpen}
            >
              <Bell className="h-4 w-4 text-[var(--header-accent)]" aria-hidden="true" />
              {totalAlertsCount > 0 && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setThemeDropdownOpen((prev) => !prev)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-[var(--header-border)] bg-[var(--sidebar-box-bg)] text-[var(--header-accent)]"
              aria-label="Change visual theme palette"
              aria-expanded={themeDropdownOpen}
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link
              href={`/leads?company=${activeCompany}&action=new`}
              className="min-h-[44px] flex items-center gap-1 rounded-lg bg-[var(--header-accent)] text-[var(--header-bg)] px-2.5 py-1.5 text-xs font-black shadow-sm"
              title="New Lead / Deal"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Lead</span>
            </Link>

            <button
              type="button"
              onClick={() => setAppearanceMode(isDarkMode ? 'light' : 'dark')}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-[var(--header-border)] bg-[var(--sidebar-box-bg)] text-[#C8A96A]"
              aria-label={isDarkMode ? 'Switch to Light mode' : 'Switch to Dark mode'}
              title={isDarkMode ? 'Light Mode' : 'Dark Mode'}
            >
              {isDarkMode ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Center: ACTIVE ENTITY VIEW with Brand Logos & Centered Designation */}
        <div className="order-3 2xl:order-2 flex flex-col items-center justify-center gap-1 bg-[var(--sidebar-box-bg)] px-2.5 py-1.5 rounded-xl border border-[var(--header-border)] shadow-sm w-full 2xl:w-auto 2xl:mx-auto max-w-full">
          {/* Top Row: Entity Switcher Pills */}
          <div className="flex items-center gap-1 flex-wrap 2xl:flex-nowrap justify-center w-full py-0.5">
            {(Object.keys(COMPANIES) as CompanyCode[]).map((code) => {
              const isSelected = activeCompany === code;
              let activeStyle = "text-[var(--header-sub)] hover:text-white hover:bg-[var(--sidebar-hover)]";

              if (isSelected) {
                activeStyle = "bg-[var(--header-accent)] text-[var(--header-bg)] font-extrabold shadow-md";
              }

              const label =
                code === 'CONSOLIDATED'
                  ? 'All Entities'
                  : code === 'ARIELMC'
                  ? 'ArielMC'
                  : code === 'ARIEL_ENERGY'
                  ? 'Ariel Energy'
                  : code === 'BIZMAN'
                  ? 'Bizman'
                  : 'Linda Resort';

              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => switchCompany(code)}
                  className={`min-h-[44px] lg:min-h-[34px] rounded-lg px-2.5 lg:px-2 py-1 text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1 shrink-0 ${activeStyle}`}
                >
                  {code === 'CONSOLIDATED' && (
                    <img src="/logos/master-crm-icon.png" alt="Master CRM" className="h-3.5 w-3.5 rounded-full object-contain shrink-0 border border-[#C8A96A]/40" />
                  )}
                  {code === 'ARIELMC' && (
                    <img src="/logos/arielmc-logo.png" alt="ArielMC" className="h-3.5 w-auto object-contain shrink-0 bg-white px-0.5 rounded shadow-sm" />
                  )}
                  {code === 'ARIEL_ENERGY' && (
                    <img src="/logos/ariel-energy-icon.png" alt="Ariel Energy" className="h-3.5 w-3.5 rounded-full object-contain shrink-0 bg-white/95 p-[1px] shadow-sm" />
                  )}
                  {code === 'BIZMAN' && (
                    <img src="/logos/bizman-logo.jpg" alt="Bizman" className="h-3.5 w-3.5 rounded object-contain shrink-0 shadow-sm" />
                  )}
                  {code === 'LINDA' && (
                    <img src="/logos/linda-logo.png" alt="Linda Resort" className="h-3.5 w-auto max-w-[44px] object-contain shrink-0 shadow-sm" />
                  )}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Bottom Row: Active Designation in Dead Center */}
          <div className="flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] pt-1 border-t border-[var(--header-border)]/70 w-full text-center">
            <span className="text-[var(--header-sub)]/80 text-[9.5px] uppercase tracking-wider font-semibold">Designation:</span>
            <span className="text-white font-extrabold tracking-wide truncate max-w-[180px] sm:max-w-none">{meta.role}</span>
            <span className="h-1 w-1 rounded-full bg-[var(--header-accent)] opacity-80" />
            <span className="rounded bg-[var(--sidebar-hover)] px-1.5 py-0.5 font-mono font-bold text-[var(--header-accent)] text-[9.5px]">
              {meta.currency}
            </span>
          </div>
        </div>

        {/* Right on Desktop: Appearance Mode, Theme Switcher, Quick Action & Notifications */}
        <div className="order-2 2xl:order-3 hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAppearanceMode(isDarkMode ? 'light' : 'dark')}
            aria-label={isDarkMode ? 'Switch to Light mode' : 'Switch to Dark mode'}
            title={isDarkMode ? 'Light Mode' : 'Dark Mode'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-[var(--header-border)] bg-[var(--sidebar-box-bg)] hover:bg-[var(--sidebar-hover)] text-[#C8A96A] transition-all shadow-sm cursor-pointer"
          >
            {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Theme Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setThemeDropdownOpen(!themeDropdownOpen)}
              title="Change Color Theme"
              className="min-h-[44px] flex items-center gap-1.5 rounded-lg border border-[var(--header-border)] bg-[var(--sidebar-box-bg)] hover:bg-[var(--sidebar-hover)] text-[var(--header-sub)] hover:text-white px-2.5 py-1.5 text-xs font-semibold transition-all shadow-sm"
            >
              <Palette className="h-3.5 w-3.5 text-[var(--header-accent)]" />
              <div className="flex items-center gap-1">
                <div className="flex -space-x-1">
                  {activeThemeMeta.palette.slice(0, 3).map((col, idx) => (
                    <span 
                      key={idx} 
                      className="h-2.5 w-2.5 rounded-full ring-1 ring-[var(--sidebar-bg)] inline-block"
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
                <span className="hidden lg:inline text-[11px] font-semibold">{activeThemeMeta.name.split(' ')[0]}</span>
              </div>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>

            {themeDropdownOpen && (
              <div className="hidden md:block">
                <div 
                  onClick={() => setThemeDropdownOpen(false)}
                  className="fixed inset-0 z-30"
                />
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-white p-2 shadow-2xl z-40 text-xs space-y-1">
                  <div className="px-2.5 py-1.5 border-b border-[var(--sidebar-border)] flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sidebar-muted)]">Select Visual Palette</span>
                    <span className="text-[11px] text-[var(--sidebar-active-text)] font-mono">Curated Themes</span>
                  </div>

                  <div className="py-1 space-y-1 max-h-[360px] overflow-y-auto">
                    {THEMES.map((t) => {
                      const isSelected = currentTheme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setTheme(t.id);
                            setThemeDropdownOpen(false);
                          }}
                          className={`w-full min-h-[44px] rounded-xl p-2.5 text-left transition-all flex items-center justify-between ${
                            isSelected 
                              ? 'bg-[var(--sidebar-hover)] border border-[var(--sidebar-active-text)] text-white' 
                              : 'hover:bg-[var(--sidebar-hover)] border border-transparent text-[var(--sidebar-muted)]'
                          }`}
                        >
                          <div className="space-y-0.5 min-w-0 pr-2">
                            <div className="flex items-center gap-1.5">
                              <span className={`font-semibold text-xs ${isSelected ? 'text-[var(--sidebar-active-text)]' : 'text-white'}`}>
                                {t.name}
                              </span>
                              {isSelected && <Check className="h-3.5 w-3.5 text-[var(--sidebar-active-text)]" aria-hidden="true" />}
                            </div>
                            <div className="text-[11px] text-[var(--sidebar-muted)]/85 line-clamp-1">{t.description}</div>
                          </div>

                          <div className="flex items-center -space-x-1 shrink-0 pl-1">
                            {t.palette.map((col, cIdx) => (
                              <span
                                key={cIdx}
                                className="h-4 w-4 rounded-full ring-2 ring-[var(--sidebar-bg)] shadow-sm inline-block"
                                style={{ backgroundColor: col }}
                                title={col}
                              />
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Action Button: Imperial Gold Accent */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setQuickActionOpen(!quickActionOpen)}
              className="min-h-[44px] flex items-center gap-1.5 rounded-lg bg-[var(--header-accent)] hover:opacity-90 text-[var(--header-bg)] px-3.5 py-1.5 text-xs font-extrabold shadow-md transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick Action</span>
              <ChevronDown className="h-3 w-3 opacity-80" />
            </button>

            {quickActionOpen && (
              <>
                <div 
                  onClick={() => setQuickActionOpen(false)}
                  className="fixed inset-0 z-30"
                />
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-white p-1.5 shadow-2xl z-40 text-xs">
                  {/* Lead Journey 3 Steps */}
                  <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[var(--header-accent)] border-b border-[var(--sidebar-border)]/60 mb-1">
                    Commercial Lead Journey
                  </div>

                  <Link
                    href={`/leads?company=${activeCompany}&action=new-company`}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white transition-colors"
                  >
                    <Building2 className="h-4 w-4 text-[var(--sidebar-active-text)]" />
                    <span>1st. List Company Account</span>
                  </Link>

                  <Link
                    href={`/leads?company=${activeCompany}&action=new-contact`}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white transition-colors"
                  >
                    <UserPlus className="h-4 w-4 text-[#88BDF2]" />
                    <span>2nd. List Contact Person</span>
                  </Link>

                  <Link
                    href={`/leads?company=${activeCompany}&action=new`}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white transition-colors border-b border-[var(--sidebar-border)]/60 pb-2 mb-1"
                  >
                    <Plus className="h-4 w-4 text-[var(--sidebar-active-text)]" />
                    <span>3rd. Create Lead (Campaign)</span>
                  </Link>

                  <Link
                    href={`/expenses?company=${activeCompany}&action=new`}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white transition-colors"
                  >
                    <Receipt className="h-4 w-4 text-rose-400" />
                    <span>Record Deal Expense</span>
                  </Link>

                  <Link
                    href={`/contacts?company=${activeCompany}&action=new`}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white transition-colors"
                  >
                    <FileText className="h-4 w-4 text-[#88BDF2]" />
                    <span>Add New Contact</span>
                  </Link>

                  <Link
                    href={`/documents?company=${activeCompany}&action=upload`}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white transition-colors"
                  >
                    <FolderPlus className="h-4 w-4 text-[#C8A96A]" />
                    <span>Upload Document</span>
                  </Link>

                  <Link
                    href={`/personal-finance?action=new`}
                    onClick={() => setQuickActionOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)] hover:text-white transition-colors border-t border-[var(--sidebar-border)] mt-1 pt-1.5"
                  >
                    <Wallet className="h-4 w-4 text-[var(--sidebar-active-text)]" />
                    <span>Log Personal Inflow/Outflow</span>
                  </Link>
                </div>
              </>
            )}
          </div>

          {/* Executive Audio Feedback Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = toggleAudioEnabled();
              setSoundEnabled(next);
            }}
            title={soundEnabled ? 'Glass Sound Effects: Enabled (Click to Mute)' : 'Glass Sound Effects: Muted (Click to Enable)'}
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center relative rounded-lg border p-2 transition-all ${
              soundEnabled
                ? 'border-[#2C5240] bg-[#162B22] text-[#C8A96A] hover:text-white hover:bg-[#2C5240]'
                : 'border-[var(--header-border)] bg-black/20 text-[var(--header-sub)] hover:text-white'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 opacity-60" />
            )}
          </button>

          {/* Executive Notification Center (Bell with Dynamic 30-Day Renewal & Task Alerts) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotificationOpen(!notificationOpen)}
              title={totalAlertsCount > 0 ? `${totalAlertsCount} Active Alert(s) - Click to review` : "Notification Center: All Clear (0 Alerts)"}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center relative rounded-lg border p-2 transition-all ${
                notificationOpen 
                  ? 'border-[#C8A96A] bg-[#2C5240] text-white' 
                  : 'border-[#2C5240] bg-[#162B22] text-[#CFE0D5] hover:text-white hover:bg-[#2C5240]'
              }`}
            >
              <Bell className="h-4 w-4" />
              {totalAlertsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
              )}
            </button>

            {notificationOpen && (
              <>
                <div 
                  onClick={() => setNotificationOpen(false)}
                  className="fixed inset-0 z-30"
                />
                <div className="fixed md:absolute right-3 md:right-0 top-16 md:top-auto md:mt-2 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-white p-3.5 shadow-2xl z-40 text-xs space-y-3">
                  {/* Top Header */}
                  <div className="flex items-center justify-between border-b border-[var(--sidebar-border)] pb-2 px-0.5">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-lg bg-[var(--sidebar-box-bg)] text-[var(--header-accent)] flex items-center justify-center font-bold">
                        <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                      <span className="font-extrabold text-white">Executive Notification Center</span>
                    </div>
                    {totalAlertsCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-900/80 text-rose-200 border border-rose-700">
                        {totalAlertsCount} Active {totalAlertsCount === 1 ? 'Alert' : 'Alerts'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-900/80 text-emerald-200 border border-emerald-700">
                        All Clear
                      </span>
                    )}
                  </div>

                  {/* Section 1: Document Renewal Alerts (30 Days Threshold) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-1 text-xs font-bold text-[var(--header-accent)] uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Document Renewals (&le; 30 Days)</span>
                      </span>
                      <span className="text-[11px] font-mono text-[var(--header-sub)]">{expiringDocs.length} Due</span>
                    </div>

                    {expiringDocs.length === 0 ? (
                      <div className="rounded-xl border border-[var(--sidebar-border)] bg-[var(--sidebar-box-bg)] p-2.5 text-center text-xs text-[var(--header-sub)]">
                        <Check className="h-3.5 w-3.5 text-emerald-400 inline mr-1" aria-hidden="true" />
                        All vault documents current. No renewals due within 30 days.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {expiringDocs.map(doc => (
                          <Link
                            key={doc.id}
                            href={`/documents?company=${doc.companyCode}`}
                            onClick={() => setNotificationOpen(false)}
                            className="block p-2 rounded-xl border border-amber-500/40 bg-amber-950/30 hover:bg-amber-950/50 transition-all text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-amber-200 truncate">{doc.title}</span>
                              <span className="px-1.5 py-0.5 rounded text-[11px] font-mono font-bold bg-amber-400/20 text-amber-200 border border-amber-400/30 shrink-0">
                                {doc.daysLeft < 0 ? `Expired ${Math.abs(doc.daysLeft)}d ago` : `${doc.daysLeft}d left`}
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--header-sub)] flex items-center justify-between">
                              <span>Expires: {doc.expiryDate}</span>
                              <span className="font-mono text-[var(--header-accent)] uppercase font-bold">{doc.companyCode}</span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 2: Pending Action Items */}
                  <div className="space-y-1.5 border-t border-[var(--sidebar-border)] pt-2.5">
                    <div className="flex items-center justify-between px-1 text-xs font-bold text-[var(--header-accent)] uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Action Items &amp; Agenda</span>
                      </span>
                      <span className="text-[11px] font-mono text-[var(--header-sub)]">{pendingTasks.length} Pending</span>
                    </div>

                    {pendingTasks.length === 0 ? (
                      <div className="rounded-xl border border-[var(--sidebar-border)] bg-[var(--sidebar-box-bg)] p-2.5 text-center text-xs text-[var(--header-sub)]">
                        <Check className="h-3.5 w-3.5 text-emerald-400 inline mr-1" aria-hidden="true" />
                        Agenda clear. 0 pending action items.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {pendingTasks.slice(0, 4).map(task => (
                          <Link
                            key={task.id}
                            href={`/calendar?company=${task.company}`}
                            onClick={() => setNotificationOpen(false)}
                            className="block p-2 rounded-xl border border-[var(--sidebar-border)] bg-[var(--sidebar-box-bg)] hover:bg-[var(--sidebar-hover)] transition-all text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-white truncate">{task.title}</span>
                              <span className="px-1.5 py-0.5 rounded text-[11px] font-mono font-bold bg-rose-500/20 text-rose-200 border border-rose-500/30 shrink-0">
                                {task.priority}
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--header-sub)] flex items-center justify-between">
                              <span>Due: {task.dueDate} &bull; {task.dueTime}</span>
                              <span className="font-mono text-[var(--header-accent)] font-bold">{task.company}</span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer Quick Links */}
                  <div className="border-t border-[var(--sidebar-border)] pt-2.5 space-y-2 px-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setNotificationOpen(false);
                        setPushModalOpen(true);
                      }}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--header-accent)]/45 bg-[var(--header-accent)]/15 hover:bg-[var(--header-accent)]/25 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <BellRing className="h-4 w-4 text-[var(--header-accent)]" aria-hidden="true" />
                      <span>Manage iOS / Android Push Alerts</span>
                    </button>
                    <div className="flex items-center justify-between">
                      <Link
                        href="/documents"
                        onClick={() => setNotificationOpen(false)}
                        className="text-[var(--header-accent)] hover:underline flex items-center gap-1 font-semibold py-1"
                      >
                        <span>Document Center</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/calendar"
                        onClick={() => setNotificationOpen(false)}
                        className="text-[var(--header-sub)] hover:text-white flex items-center gap-1 font-semibold py-1"
                      >
                        <span>Calendar &amp; Tasks</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Executive Vault Lock Button */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('lock-crm-vault'))}
            title="Lock Executive Vault (Requires Passcode / Biometric to return)"
            className="min-h-[44px] flex items-center gap-1.5 rounded-lg border border-[#C8A96A]/60 bg-[#162B22] hover:bg-rose-950/70 px-3 py-2 text-[#C8A96A] hover:text-rose-300 transition-all shadow-sm shrink-0"
          >
            <Lock className="h-4 w-4" />
            <span className="hidden xl:inline text-xs font-bold">Lock Vault</span>
          </button>
        </div>
      </div>

      {/* Mobile Theme Palette Sheet (< md) */}
      {themeDropdownOpen && (
        <div className="md:hidden">
          <div onClick={() => setThemeDropdownOpen(false)} className="fixed inset-0 z-40 bg-black/50" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Select Visual Theme"
            className="fixed right-3 left-3 top-[calc(env(safe-area-inset-top,0px)+4rem)] rounded-2xl border border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-white p-3 shadow-2xl z-50 text-xs space-y-2 max-h-[75dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--sidebar-border)] pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--header-accent)]">Visual Theme Palette</span>
              <button
                type="button"
                onClick={() => setThemeDropdownOpen(false)}
                aria-label="Close theme picker"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--header-sub)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1.5">
              {THEMES.map((t) => {
                const isSelected = currentTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTheme(t.id);
                      setThemeDropdownOpen(false);
                    }}
                    className={`w-full min-h-[44px] rounded-xl p-2.5 text-left flex items-center justify-between ${
                      isSelected
                        ? 'bg-[var(--sidebar-hover)] border border-[var(--sidebar-active-text)] text-white'
                        : 'border border-transparent text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover)]'
                    }`}
                  >
                    <span className="font-semibold text-xs">{t.name}</span>
                    <div className="flex items-center -space-x-1">
                      {t.palette.map((col, idx) => (
                        <span key={idx} className="h-4 w-4 rounded-full ring-2 ring-[var(--sidebar-bg)]" style={{ backgroundColor: col }} />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Notification Drawer (< md) */}
      {notificationOpen && (
        <div className="md:hidden">
          <div onClick={() => setNotificationOpen(false)} className="fixed inset-0 z-40 bg-black/50" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Executive Notification Center"
            className="fixed right-3 left-3 top-[calc(env(safe-area-inset-top,0px)+4rem)] rounded-2xl border border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-white p-3.5 shadow-2xl z-50 text-xs space-y-3 max-h-[75dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--sidebar-border)] pb-2">
              <span className="font-extrabold text-white">Executive Notifications ({totalAlertsCount})</span>
              <button
                type="button"
                onClick={() => setNotificationOpen(false)}
                aria-label="Close notifications"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--header-sub)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setNotificationOpen(false);
                setPushModalOpen(true);
              }}
              className="w-full min-h-[44px] rounded-xl border border-[var(--header-accent)]/45 bg-[var(--header-accent)]/15 text-white font-bold flex items-center justify-center gap-2"
            >
              <BellRing className="h-4 w-4 text-[var(--header-accent)]" aria-hidden="true" />
              <span>Security &amp; Push Alerts</span>
            </button>
            <div className="flex items-center justify-between pt-1">
              <Link href="/documents" onClick={() => setNotificationOpen(false)} className="min-h-[44px] flex items-center gap-1 font-semibold text-[var(--header-accent)]">
                <span>Renewals ({expiringDocs.length})</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href="/calendar" onClick={() => setNotificationOpen(false)} className="min-h-[44px] flex items-center gap-1 font-semibold text-[var(--header-sub)]">
                <span>Tasks ({pendingTasks.length})</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {pushModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto"
          onClick={() => setPushModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mcrm-push-modal-title"
            className="w-full max-w-lg rounded-2xl border border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] p-4 shadow-2xl space-y-3 my-auto max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span id="mcrm-push-modal-title" className="text-xs font-bold uppercase tracking-wider text-[var(--header-accent)]">
                Master CRM Security &amp; Push Alerts
              </span>
              <button
                type="button"
                onClick={() => setPushModalOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--header-sub)] hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close security and push settings"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <PasskeyManager />
            <PushNotificationManager appName="Master CRM" />
          </div>
        </div>
      )}
    </header>
  );
}
