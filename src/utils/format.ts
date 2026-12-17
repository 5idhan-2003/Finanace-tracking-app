import { CURRENCIES, CurrencyCode } from '../types/finance';

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options?: { signed?: boolean }
): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.INR;
  const abs = Math.abs(Number(amount) || 0);
  const formatted = abs.toLocaleString(cfg.locale, {
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
  });
  const sign = options?.signed
    ? amount < 0
      ? '−'
      : '+'
    : amount < 0
      ? '−'
      : '';
  return `${sign}${cfg.symbol}${formatted}`;
}

export function getTodayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function getCurrentMonthKey(): string {
  return getTodayISO().slice(0, 7);
}

export interface MonthOption {
  key: string; // YYYY-MM
  shortLabel: string; // Dec 2026
  label: string; // December 2026
  daysInMonth: number;
}

export function buildMonthOption(key: string): MonthOption {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y || new Date().getFullYear(), (m || 1) - 1, 1);
  const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return {
    key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
    shortLabel: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    daysInMonth,
  };
}

export function getSelectableMonths(): MonthOption[] {
  const now = new Date();
  const list: MonthOption[] = [];
  for (let offset = -4; offset <= 1; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    list.push(buildMonthOption(key));
  }
  return list;
}

export function formatHumanDate(iso: string): string {
  const today = getTodayISO();
  if (iso === today) return 'Today';

  const now = new Date();
  const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yestISO = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
  if (iso === yestISO) return 'Yesterday';

  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getDaysRemainingInMonth(monthKey: string): { daysLeft: number; referenceDay: number; totalDays: number } {
  const [y, m] = monthKey.split('-').map(Number);
  const totalDays = new Date(y, m, 0).getDate();
  const currentKey = getCurrentMonthKey();

  if (monthKey === currentKey) {
    const todayDay = new Date().getDate();
    return { daysLeft: Math.max(1, totalDays - todayDay + 1), referenceDay: todayDay, totalDays };
  }
  if (monthKey < currentKey) {
    return { daysLeft: 1, referenceDay: totalDays, totalDays };
  }
  return { daysLeft: totalDays, referenceDay: 1, totalDays };
}
