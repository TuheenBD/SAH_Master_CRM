# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary user: Syed Akramul Hassan (`tuheen@arielmc.com`), Founder & Managing Director, operating Master CRM across desktop browsers (Chrome/Safari) and iOS Safari standalone PWA (`mobile` / `viewport-fit=cover`). Strictly isolated to the Founder (`SUPERADMIN_EMAILS = tuheen@arielmc.com`); staff access is explicitly prohibited and routed to `ArielMC™ CRM` via the Staff Portal (`crm.arielmc.com` / `portal.arielmc.com`).

## Product Purpose

Personal multi-company executive operating system unifying pipeline CRM, master contact rolodex, document & expiry vault, deal-wise expense accounting, double-entry corporate ledger, personal commission & settlement tracking, workflow drips, calendar tasks, and persistent executive scratchpad across four operating entities.

## Positioning

A private, zero-staff founder vault (`https://master.arielmc.com`) that reconciles disparate industries—DOOH media inventory, luxury eco-resort hospitality, global B2B export compendiums, and turnkey C&I solar EPC—under one consolidated accounting and pipeline model with WebAuthn biometric passkey unlock and 15-minute sliding server-enforced sessions.

## Operating Context

- **Operating Entities**:
  1. `ARIELMC` (`Ariel Marketing & Communications Limited` — Global Export Compendiums; USD base currency)
  2. `BIZMAN` (`Bizman Media Limited` — OOH, DOOH & Experiential Activations; BDT base currency)
  3. `LINDA` (`Linda Resort Limited` — Luxury Eco-Resort Hospitality, Pool Villas & Investor Timeshare; BDT base currency)
  4. `ARIEL_ENERGY` (`Ariel Renewable Energy Limited` — Turnkey C&I Rooftop Solar EPC; external handoff at `energy.arielmc.com/crm`)
- **Primary Devices & Security Context**: iOS Safari Home Screen PWA (`display: standalone`) and Desktop Chrome/Safari, protected by HTTP-only signed session cookies (`mcrm_session`), W3C WebAuthn L2 passkeys (Face ID / Touch ID), optional TOTP 2FA, 30-second background lock (`AppLockGate`), 15-minute idle timeout (`900s`), and Web Push alerts (`/sw.js`).
- **Sound & Notification Feedback**: Web Push opt-in notifications in Security & Alerts and opt-in tactile glass sound toggle in the top header (`master_crm_sound_enabled`, muted by default).

## Capabilities and Constraints

- **Strictly Private Founder Boundary**: Never expose Master CRM data, Bizman Media, or Linda Resort to `mobile.arielmc.com`, `portal.arielmc.com`, or staff sessions.
- **No Unwired Placeholder Data Claims**: Local client workspaces (`/leads`, `/contacts`, `/expenses`, `/documents`, `/calendar`, `/scratchpad`) persist deterministically in `localStorage` and share consistent keys across modules (`sah_master_crm_documents_v2` for synced documents) when running standalone or before server API sync.
- **Mobile Ergonomics Floor**: `>= 44×44px` interactive tap targets, `>= 16px` mobile form input font sizing, safe-area inset clearances (`env(safe-area-inset-top/bottom)`), and responsive `<md` card views.
- **Domain Modules**: Dashboard (`/`), Master Contacts (`/contacts`), Leads & Pipeline (`/leads`), Document Center (`/documents`), Inventory & Catalog (`/inventory`), Deal Expenses (`/expenses`), Corporate Accounting (`/finance`), Personal Finance Vault (`/personal-finance`), Executive Reports (`/reports`), Email Drips (`/automations`), Calendar & Tasks (`/calendar`), Executive Scratchpad (`/scratchpad`).

## Brand Commitments

- **Exact Spelling Rule**: Always spell **`ArielMC`** with capital `A`, lowercase `riel`, capital `M`, capital `C`, zero space (`ArielMC`, never `Ariel MC`, `Arielmc`, or `ARIELMC` in visible copy).
- **Seal & Logo Contrast**: The `ArielMC` wordmark logo requires a protective `#FFFFFF` background badge (`[data-brand-badge="white"]`) across all Dark and Light palettes; the `SAH` Executive Seal appears on a deep `#0A1628` badge with Imperial Gold (`#C8A96A`) border.
