# Kakei

A quiet, monochrome personal finance app built for **iOS and Android** with **React Native (Expo)**, **TypeScript**, and **100% local on-device SQLite**.

Inspired by Japanese *Kakeibo* mindful budgeting, Apple's Human Interface Guidelines, and Notion's calm black-and-white minimalism.

## Highlights

- **Instant Overview Dashboard:** Remaining monthly budget, progress bar, Income / Spent / Safe-per-day metrics, interactive 7-day monochrome spend rhythm, top categories, and recent entries.
- **3-Second Quick Add:** Floating `+` button opens a native bottom sheet with a built-in tactile numeric keypad, `Expense / Income` toggle, category chips, and optional note.
- **Full Searchable Ledger:** Filter by `All / Expenses / Income`, search notes or categories, filter by category pills, and inspect or delete entries.
- **Budgets & Recurring Bills (`Plan`):** Editable monthly spending cap, tap-to-edit per-category limits with non-color `Over` indicators, and recurring bills with one-tap `Mark Paid`.
- **Private Local Vault (`Vault`):** Zero accounts, zero cloud servers, zero tracking. Everything stays in on-device SQLite with optional Face ID / Fingerprint App Lock, currency switcher (`INR`, `USD`, `EUR`, `GBP`), and native **JSON / CSV export**.
- **Automatic Light & Dark Mode:** Monochrome semantic palette verified for ≥ 4.5:1 WCAG AA contrast in both appearances.

## Project Structure

```
.
├── App.tsx                       # Root shell, biometric lock gate, toast & modals
├── app.json                      # Expo config (iOS/Android icons, automatic Light/Dark, SQLite, Face ID)
├── assets/                       # Monochrome Open Ring icon & Android adaptive assets
├── docs/prototype.html           # Interactive HTML/CSS monochrome mobile prototype
└── src/
    ├── theme/tokens.ts           # Verified Light & Dark monochrome design tokens
    ├── types/finance.ts          # Domain types & category definitions
    ├── db/database.ts            # Local SQLite persistence (with web fallback)
    ├── store/FinanceContext.tsx  # Reactive app state & derived month queries
    ├── utils/format.ts           # Currency & date formatters
    ├── components/               # Seamless Header, Liquid Glass FloatingDock, QuickAddSheet, etc.
    └── screens/                  # OverviewScreen, LedgerScreen, PlanScreen, VaultScreen
```

## Running Locally

Requires **Node 22+** (Expo SDK 58).

```bash
npm install
npm start
```

- Scan the QR code with **Expo Go** on iOS or Android
- Or press `i` for iOS Simulator / `a` for Android Emulator

## Type Check

```bash
npx tsc --noEmit
```
