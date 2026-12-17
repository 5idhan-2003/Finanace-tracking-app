export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type TransactionType = 'expense' | 'income';
export type TabKey = 'overview' | 'ledger' | 'plan' | 'vault';
export type ThemeMode = 'system' | 'light' | 'dark';

export const EXPENSE_CATEGORIES = [
  'Food',
  'Groceries',
  'Coffee',
  'Transport',
  'Bills',
  'Shopping',
  'Health',
  'Other',
] as const;

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Refund',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type CategoryName = ExpenseCategory | IncomeCategory;

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: CategoryName;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export interface RecurringBill {
  id: string;
  name: string;
  amount: number;
  dueDay: number; // 1..28
  paidMonths: string[]; // ['2026-12', ...]
}

export interface AppSettings {
  currency: CurrencyCode;
  monthlyBudget: number;
  appLock: boolean;
  themeMode: ThemeMode;
}

export interface FinanceSnapshot {
  settings: AppSettings;
  categoryLimits: Record<string, number>;
  bills: RecurringBill[];
  transactions: Transaction[];
}

export const CURRENCIES: Record<CurrencyCode, { symbol: string; locale: string; label: string }> = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR · ₹' },
  USD: { symbol: '$', locale: 'en-US', label: 'USD · $' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR · €' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP · £' },
};
