'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Save, CheckCircle2, Copy } from 'lucide-react';

const STORAGE_KEY = 'master_crm_scratchpad';

const DEFAULT_SCRATCHPAD = `# Executive Master Scratchpad
**Active Entities:** Ariel Marketing & Communications | Bizman Media Limited | Linda Resort Limited | Ariel Renewable Energy Limited

---

## 1. ArielMC Export Pipeline (Managing Director)
- [ ] EcoLiving UK: 25,000 Pcs Jute Tote Bags order pending T/T advance.
- [ ] Munich Living Germany: Terracotta Pottery & Ceramic dinnerware safety tests (EU 84/500/EEC).
- [ ] Melbourne Artisan Goods: Vegetable-tanned leather duffel samples approval.

## 2. Bizman Media Action Notes (Director & CEO)
- [ ] Review revenue share on 50+ partner vendor screens in Chittagong & Sylhet.
- [ ] Dhanmondi 27 LED screen P6 outdoor power supply module replaced.
- [ ] Finalize Grameenphone Ramadan bundle pricing (negotiate 10% wholesale vendor discount).

## 3. Linda Resort Limited Checklist (Executive Director)
- [ ] Fast-Track 9-Month Execution Plan: Review Couple Private Pool Villa foundation milestones.
- [ ] Finalize Grand Banquet Hall audiovisual specs for SCB Corporate Leadership Retreat.
- [ ] High-Net-Worth Investor Timeshare pitch: Send shareholder agreement deed to Dr. Tariqul Islam.
- [ ] German pool filtration pump and underwater LED lighting inspection with AquaPure team.
`;

export default function ScratchpadPage() {
  const [content, setContent] = useState<string>(DEFAULT_SCRATCHPAD);
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [copied, setCopied] = useState<boolean>(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        setContent(saved);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSaveStatus('saving');
    debounceRef.current = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, content);
        setSaveStatus('saved');
      } catch {
        setSaveStatus('idle');
      }
    }, 450);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [content, hydrated]);

  const handleSaveNow = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSaveStatus('saving');
    try {
      localStorage.setItem(STORAGE_KEY, content);
    } catch {}
    setTimeout(() => {
      setSaveStatus('saved');
    }, 150);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--main-border)] pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--main-brand-green)]">
            Executive Notepad
          </h1>
          <p className="text-xs text-[var(--main-muted)] mt-1">
            Persistent Markdown scratchpad for deal calculations, quotation drafts, and strategic agendas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {saveStatus === 'saved' && (
            <span role="status" className="flex items-center gap-1 text-xs font-semibold text-emerald-700 mr-1">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Saved locally</span>
            </span>
          )}
          {saveStatus === 'saving' && (
            <span role="status" className="text-xs text-[var(--main-muted)] mr-1">
              Saving...
            </span>
          )}

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[44px] flex items-center gap-1.5 rounded-lg border border-[var(--main-border)] bg-[var(--main-card)] px-3.5 py-2 text-xs font-semibold text-[var(--main-text)] hover:bg-[var(--main-card-sub)] transition-colors"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copied ? 'Copied!' : 'Copy Markdown'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveNow}
            disabled={saveStatus === 'saving'}
            className="min-h-[44px] flex items-center gap-1.5 rounded-lg bg-[var(--main-brand-green)] px-4 py-2 text-xs font-semibold text-[var(--main-bg)] shadow hover:opacity-90 transition-colors disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saveStatus === 'saving' ? 'Saving...' : 'Save Notepad'}</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--main-border)] bg-[var(--main-card)] p-4 sm:p-5 space-y-3 shadow-sm">
        <label htmlFor="mcrm-scratchpad-editor" className="block text-xs font-bold text-[var(--main-text)]">
          Markdown Notes
        </label>
        <textarea
          id="mcrm-scratchpad-editor"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={20}
          className="w-full rounded-lg border border-[var(--main-border)] bg-[var(--main-card-sub)] p-4 text-base md:text-xs font-mono text-[var(--main-text)] leading-relaxed"
          placeholder="Type your notes in Markdown..."
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--main-muted)]">
          <span>Supports Markdown headers (#), checklists (- [ ]), and bold (**text**).</span>
          <span>Auto-saved in this browser&apos;s local storage.</span>
        </div>
      </div>
    </div>
  );
}
