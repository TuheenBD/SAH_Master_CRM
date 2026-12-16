---
name: Master CRM Founder Executive Vault
colors:
  surface: '#ffffff'
  surface-dim: '#f0f4f1'
  surface-bright: '#ffffff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#faf9f5'
  surface-container: '#f0f4f1'
  surface-container-high: '#e8efe8'
  surface-container-highest: '#dde3dd'
  on-surface: '#1a1a1a'
  on-surface-variant: '#6b7269'
  inverse-surface: '#1f3a2e'
  inverse-on-surface: '#faf9f5'
  outline: '#dde3dd'
  outline-variant: '#c8a96a'
  surface-tint: '#c8a96a'
  primary: '#1f3a2e'
  on-primary: '#ffffff'
  primary-container: '#f0fdf4'
  on-primary-container: '#15803d'
  inverse-primary: '#c8a96a'
  secondary: '#2563eb'
  on-secondary: '#ffffff'
  secondary-container: '#dbeafe'
  on-secondary-container: '#1d4ed8'
  tertiary: '#ea580c'
  on-tertiary: '#ffffff'
  tertiary-container: '#ffedd5'
  on-tertiary-container: '#c2410c'
  error: '#b3261e'
  on-error: '#ffffff'
  error-container: '#fef2f2'
  on-error-container: '#991b1b'
  primary-fixed: '#172d24'
  primary-fixed-dim: '#08130e'
  on-primary-fixed: '#ffffff'
  on-primary-fixed-variant: '#cfe0d5'
  secondary-fixed: '#3b82f6'
  secondary-fixed-dim: '#1d4ed8'
  on-secondary-fixed: '#ffffff'
  on-secondary-fixed-variant: '#eff6ff'
  tertiary-fixed: '#f97316'
  tertiary-fixed-dim: '#c2410c'
  on-tertiary-fixed: '#ffffff'
  on-tertiary-fixed-variant: '#fff7ed'
  background: '#faf9f5'
  on-background: '#1a1a1a'
  surface-variant: '#f0f4f1'
typography:
  display-lg:
    fontFamily: System Sans
    fontSize: 30px
    fontWeight: '800'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: System Sans
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.015em
  title-lg:
    fontFamily: System Sans
    fontSize: 16px
    fontWeight: '700'
    lineHeight: 22px
    letterSpacing: -0.01em
  body-base:
    fontFamily: System Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-bold:
    fontFamily: System Sans
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 19px
    letterSpacing: 0em
  label-caps:
    fontFamily: UI Monospace
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.08em
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  full: 999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 32px
  4xl: 48px
---

# Design System: Master CRM Founder Vault (`master.arielmc.com` / `Master-CRM`)

## 1. Visual Theme & Atmosphere
**Master CRM** (`SAH_Master_CRM`) is the strict single-operator Founder executive vault (`tuheen@arielmc.com`) unifying contacts, deals, expenses, personal finance, inventory, and consolidated statements across multiple personal ventures: **Bizman**, **Adpro**, **Linda Resort**, and **ArielMC**.

Anchored on the **Heritage Leather & Sand** default (`arielmc-erp` mapped from `crm-green`), its responsive layout renders Light Ivory ground (`--main-bg: #FAF9F5`) with `#FFFFFF` executive cards and an authoritative `#1F3A2E` dark rail + `#C8A96A` gold chrome, seamlessly inverting in Dark Mode (`html[data-mode="dark"]`) to `#08130E` obsidian canvas, `#11221A` cards, `#183226` recessed wells, and `#284B3A` hairline borders across all 8 ArielMC Enterprise color palettes.

---

## 2. Color Palette & Roles

### Core & Venture Distinction Tokens (`tailwind.config.ts` & `src/app/globals.css`)
* **Canvas & Surface Variables:** `background: var(--main-bg)` (`#FAF9F5` light / `#08130E` dark), `foreground: var(--main-text)`, `border: var(--main-border)`.
* **Venture Color Anchors (`tailwind.config.ts`):**
  * **ArielMC (`ariel`):** `#F0FDF4` (50), `#DCFCE7` (100), `#22C55E` (500), `#16A34A` (600), `#15803D` (700) alongside Heritage Forest `#1F3A2E` & Gold `#C8A96A`.
  * **Bizman (`bizman`):** `#EFF6FF` (50), `#DBEAFE` (100), `#3B82F6` (500), `#2563EB` (600), `#1D4ED8` (700).
  * **Adpro (`adpro`):** `#FFF7ED` (50), `#FFEDD5` (100), `#F97316` (500), `#EA580C` (600), `#C2410C` (700).
* **Sidebar & Header Chrome (`#1F3A2E` / `#2C5240` border):** Preserves dark executive contrast in both Light and Dark modes, while killing harsh gradients (`bg-gradient-to-*`) cleanly in Dark Mode and explicitly exempting `[data-brand-badge="white"]` logos so square emblems stay crisp.
* **Synchronized 8-Palette System:** Mirrors `ArielMC™ Staff Portal` across `arielmc-erp` (Heritage Leather & Sand), `royal-blue`, `hydrangea`, `california-beaches`, `mossy-hollow`, `ink-wash`, `fresh-peach`, and `stormy-morning` via `arielmc_shared_theme` and `arielmc_shared_mode`.

---

## 3. Typography Rules
* **Numeric Precision:** `:root` enforces `font-variant-numeric: tabular-nums` globally so consolidated multi-company revenue, BDT/USD balances, and Linda Resort capex lines align cleanly across tables.
* **Touch Input Floor (`<= 767px`):** All inputs, selects, and textareas enforce `font-size: 16px !important` to block iOS auto-zoom.

---

## 4. Component Stylings
* **Fixed Sidebar (`Sidebar.tsx` — `lg:pl-64` offset):** `256px` (`w-64`) desktop rail (`border-r border-[#2C5240] bg-[#1F3A2E]`) organizing `CORE CRM & ASSETS` (Executive Dashboard, Master Contacts, Leads & Pipeline, Document Center, Inventory & Catalog), `FINANCE & COMMERCE` (Deal Expenses, Corporate Accounting, Personal Finance Vault, Executive Reports), and `PRODUCTIVITY & AUTOMATION` (Email Drips), plus a live company-context switcher (`CONSOLIDATED`, `Bizman`, `Adpro`, `Linda Resort`, `ArielMC`).
* **Sticky Top Header (`Header.tsx`):** `h-16` dark-chrome top bar aligned cleanly above the scrolling `max-w-7xl` page body.
* **PWA Biometric Gate & Sound Engine:** Wraps `[data-crm-shell="1"]` inside `AuthGuard`, hiding content cleanly during cold launch when `html[data-pwa-locked="1"]`, paired with `SoundAndGlassProvider` and `ServiceWorkerRegistrar`.

---

## 5. Layout Principles
* **Dual-Column Executive Frame:** Desktop pairs a `256px` left sidebar with a `max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6` workspace container (`print:hidden` sidebar/header, `print:bg-white` clean statement output).
* **Multi-Venture Filter Discipline:** Every list and KPI strip tags records cleanly with `bizman`, `adpro`, or `ariel` accents so consolidated and single-entity views remain visually unambiguous.

---

## 6. Stitch Generation Notes
* Keep screens anchored to **Light Ivory `#FAF9F5` + White `#FFFFFF` cards** framed by a **`#1F3A2E` dark rail** (`#08130E` / `#11221A` in Dark Mode), using **Blue (`#2563EB`) for Bizman**, **Orange (`#EA580C`) for Adpro**, and **Forest/Green (`#1F3A2E` / `#16A34A`) + Gold (`#C8A96A`) for ArielMC**.
* Emphasize Founder-only governance (`tuheen@arielmc.com`), multi-entity switchers, and `tabular-nums` accounting tables cleanly with zero public marketing clutter.
