# Master CRM — Design System & Craft Standards (`Operate` Mode)

## 1. Visual Architecture & Theme Matrix

Master CRM operates in **Operate** mode: clarity, dense scannability, predictable interactive affordances, and restrained ornament across **9 switchable palettes** (`arielmc-erp`, `royal-blue`, `hydrangea`, `executive-dark`, `ink-wash`, `fresh-peach`, `stormy-morning`, `california-beaches`, `mossy-hollow`) in both **Light** and **Dark** (`data-mode="dark"`) themes.

### Semantic CSS Variables (Single Source of Truth in `src/app/globals.css`)
- **Canvas & Surfaces**: `--main-bg`, `--main-card`, `--main-card-sub`, `--main-border`
- **Typography Ink**: `--main-text` (`>= 4.5:1`), `--main-muted` (`>= 4.5:1` on `--main-card` across all 9 themes), `--main-brand-green`, `--main-brand-gold` / `--main-brand-gold-ink`
- **Chrome**: `--header-bg`, `--header-text`, `--header-border`, `--header-accent`, `--sidebar-bg`, `--sidebar-border`, `--sidebar-text`, `--sidebar-active-bg`, `--sidebar-active-text`, `--sidebar-box-bg`
- **Theme Sync Key**: `arielmc_shared_theme` (`light` | `dark`) synced between `localStorage` and cookie (`max-age=31536000`).

### Light/Dark Parity Rules
- Never leave raw dark-slate classes (`bg-slate-900`, `text-slate-300`, `bg-indigo-600`) or hardcoded cream/white hero gradients (`from-[#FBF9F4] via-white`) without explicit `html[data-mode="dark"]` counterparts or CSS variable mapping.
- Light-only utility overrides (`text-emerald-400 -> #1E6B3A`, etc.) **must** stay scoped to `html:not([data-mode="dark"])` so dark cards never render dark-green/indigo ink.
- On white/cream light surfaces, reserve Imperial Gold `#C8A96A` for borders/fills and use high-contrast `#8C6D2D` / `#785922` (`>= 4.5:1`) for small gold copy.

---

## 2. Typography & Numeric Discipline

- **Font Stack**: System UI sans (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, ...`) with `tabular-nums` (`font-variant-numeric: tabular-nums`) globally enabled for currency, BDT (`৳`), USD (`$`), dates, and ledger math.
- **Readable Floor**: Avoid `8.5px`–`10px` body/form text; use `12px` minimum for labels/metadata (`11px` max reserved for compact status badges) and `>= 16px` (`text-base md:text-sm`) on mobile form inputs.
- **Heading Hygiene**: Omit decorative uppercase kicker eyebrows directly above page `<h1>` titles and avoid jargon like `"Polymorphic"` or `"Sovereign Enclave"` in favor of direct domain labels.

---

## 3. Interaction, Accessibility & Motion Craft Floor

- **Focus & Keyboard**: Never suppress focus outlines (`outline-none`) without a visible `:focus-visible` ring (`2px solid var(--main-brand-gold)` / `var(--header-accent)`). All interactive card triggers use semantic `<button>` or `role="button" tabIndex={0}` with `Enter`/`Space` handling.
- **Dialogs & Overlays**: Every modal uses `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` dismissal, and backdrop close (unless explicit choice is required). Blocking native `alert()` and `window.confirm()` are forbidden; use inline validation and non-blocking confirm dialogs.
- **Motion & Audio Restraint**: Respect `@media (prefers-reduced-motion: reduce)` across all transitions/animations. Avoid continuous `animate-ping` status dots and default `backdrop-filter` blur on every hoverable card/button. Hover sound effects remain opt-in (`master_crm_sound_enabled = false` default).
- **Resilient Boundaries**: Provide Next.js `src/app/error.tsx`, `src/app/global-error.tsx`, and `src/app/not-found.tsx` styled with the active theme tokens.

---

## 4. Mobile & Responsive Contract

- Mobile drawer (`Sidebar.tsx`) uses scrollable `<nav className="flex-1 overflow-y-auto">` so navigation never clips at short viewports (`<850px`) or 200% zoom, keeping `Sign Out` and `Security & Alerts` anchored in the sticky footer.
- All interactive mobile/tablet controls maintain `>= 44×44px` hit areas, and mobile users can access Theme Switcher & Notification Center directly from the drawer/header.
- All data modules keep responsive `< md` card views alongside desktop tables.
