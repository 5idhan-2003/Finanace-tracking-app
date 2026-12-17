import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildEmptySnapshot,
  dbDeleteBill,
  dbDeleteTransaction,
  dbInsertBill,
  dbInsertTransaction,
  dbSaveCategoryLimit,
  dbSaveSetting,
  dbSetBillPaid,
  dbUpdateBill,
  initDatabase,
  replaceAllData,
} from '../db/database';
import { ThemePreferenceContext } from '../theme/tokens';
import {
  AppSettings,
  CategoryName,
  CurrencyCode,
  FinanceSnapshot,
  RecurringBill,
  ThemeMode,
  Transaction,
  TransactionType,
} from '../types/finance';
import { buildMonthOption, getCurrentMonthKey, getDaysRemainingInMonth, MonthOption } from '../utils/format';

interface FinanceContextValue {
  ready: boolean;
  snapshot: FinanceSnapshot;
  selectedMonth: MonthOption;
  activeMonthKeys: Set<string>;
  setSelectedMonthKey: (key: string) => void;
  monthTransactions: Transaction[];
  addTransaction: (input: {
    type: TransactionType;
    amount: number;
    category: CategoryName;
    note: string;
    date?: string;
  }) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateMonthlyBudget: (amount: number) => Promise<void>;
  updateCategoryLimit: (category: string, limit: number) => Promise<void>;
  addBill: (input: { name: string; amount: number; dueDay: number }) => Promise<void>;
  updateBill: (input: { id: string; name: string; amount: number; dueDay: number }) => Promise<void>;
  deleteBill: (billId: string) => Promise<void>;
  toggleBillPaid: (billId: string) => Promise<{ paid: boolean; billName: string }>;
  setCurrency: (currency: CurrencyCode) => Promise<void>;
  setAppLock: (enabled: boolean) => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  clearAllTransactions: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const EMPTY_SNAPSHOT: FinanceSnapshot = {
  settings: { currency: 'INR', monthlyBudget: 0, appLock: false, themeMode: 'system' },
  categoryLimits: {},
  bills: [],
  transactions: [],
};

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [snapshot, setSnapshot] = useState<FinanceSnapshot>(EMPTY_SNAPSHOT);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() => getCurrentMonthKey());

  useEffect(() => {
    let active = true;
    initDatabase().then((initial) => {
      if (active) {
        setSnapshot(initial);
        setReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedMonth = useMemo(() => buildMonthOption(selectedMonthKey), [selectedMonthKey]);

  const activeMonthKeys = useMemo(() => {
    const set = new Set<string>();
    for (const t of snapshot.transactions) {
      if (t.date.length >= 7) set.add(t.date.slice(0, 7));
    }
    return set;
  }, [snapshot.transactions]);

  const monthTransactions = useMemo(
    () =>
      snapshot.transactions
        .filter((t) => t.date.startsWith(selectedMonth.key))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    [snapshot.transactions, selectedMonth.key]
  );

  const addTransaction = useCallback(
    async (input: { type: TransactionType; amount: number; category: CategoryName; note: string; date?: string }) => {
      const { referenceDay } = getDaysRemainingInMonth(selectedMonth.key);
      const defaultDate = `${selectedMonth.key}-${String(referenceDay).padStart(2, '0')}`;
      const tx: Transaction = {
        id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: input.type,
        amount: input.amount,
        category: input.category,
        note: input.note.trim() || input.category,
        date: input.date || defaultDate,
        createdAt: Date.now(),
      };
      await dbInsertTransaction(tx);
      setSnapshot((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
      }));
    },
    [selectedMonth.key]
  );

  const deleteTransaction = useCallback(async (id: string) => {
    await dbDeleteTransaction(id);
    setSnapshot((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  }, []);

  const updateMonthlyBudget = useCallback(async (amount: number) => {
    await dbSaveSetting('monthlyBudget', String(amount));
    setSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, monthlyBudget: amount },
    }));
  }, []);

  const updateCategoryLimit = useCallback(async (category: string, limit: number) => {
    await dbSaveCategoryLimit(category, limit);
    setSnapshot((prev) => {
      const nextLimits = { ...prev.categoryLimits };
      if (limit > 0) nextLimits[category] = limit;
      else delete nextLimits[category];
      return { ...prev, categoryLimits: nextLimits };
    });
  }, []);

  const addBill = useCallback(async (input: { name: string; amount: number; dueDay: number }) => {
    const bill: RecurringBill = {
      id: `b_${Date.now()}`,
      name: input.name.trim(),
      amount: input.amount,
      dueDay: Math.min(28, Math.max(1, input.dueDay)),
      paidMonths: [],
    };
    await dbInsertBill(bill);
    setSnapshot((prev) => ({
      ...prev,
      bills: [...prev.bills, bill].sort((a, b) => a.dueDay - b.dueDay),
    }));
  }, []);

  const updateBill = useCallback(
    async (input: { id: string; name: string; amount: number; dueDay: number }) => {
      const cleaned = {
        id: input.id,
        name: input.name.trim(),
        amount: input.amount,
        dueDay: Math.min(28, Math.max(1, input.dueDay)),
      };
      await dbUpdateBill(cleaned);
      setSnapshot((prev) => ({
        ...prev,
        bills: prev.bills
          .map((b) => (b.id === cleaned.id ? { ...b, ...cleaned } : b))
          .sort((a, b) => a.dueDay - b.dueDay),
      }));
    },
    []
  );

  const deleteBill = useCallback(async (billId: string) => {
    await dbDeleteBill(billId);
    setSnapshot((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== billId),
    }));
  }, []);

  const toggleBillPaid = useCallback(
    async (billId: string): Promise<{ paid: boolean; billName: string }> => {
      const bill = snapshot.bills.find((b) => b.id === billId);
      if (!bill) return { paid: false, billName: '' };

      const mk = selectedMonth.key;
      const alreadyPaid = bill.paidMonths.includes(mk);
      const nextPaid = !alreadyPaid;

      await dbSetBillPaid(billId, mk, nextPaid);

      let newTx: Transaction | null = null;
      if (nextPaid) {
        const { referenceDay } = getDaysRemainingInMonth(mk);
        const dayStr = String(Math.min(bill.dueDay, referenceDay)).padStart(2, '0');
        newTx = {
          id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'expense',
          amount: bill.amount,
          category: 'Bills',
          note: bill.name,
          date: `${mk}-${dayStr}`,
          createdAt: Date.now(),
        };
        await dbInsertTransaction(newTx);
      }

      setSnapshot((prev) => ({
        ...prev,
        bills: prev.bills.map((b) =>
          b.id === billId
            ? {
                ...b,
                paidMonths: nextPaid
                  ? [...b.paidMonths, mk]
                  : b.paidMonths.filter((m) => m !== mk),
              }
            : b
        ),
        transactions: newTx ? [newTx, ...prev.transactions] : prev.transactions,
      }));

      return { paid: nextPaid, billName: bill.name };
    },
    [snapshot.bills, selectedMonth.key]
  );

  const setCurrency = useCallback(async (currency: CurrencyCode) => {
    await dbSaveSetting('currency', currency);
    setSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, currency },
    }));
  }, []);

  const setAppLock = useCallback(async (enabled: boolean) => {
    await dbSaveSetting('appLock', enabled ? '1' : '0');
    setSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, appLock: enabled },
    }));
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    await dbSaveSetting('themeMode', mode);
    setSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, themeMode: mode },
    }));
  }, []);

  const clearAllTransactions = useCallback(async () => {
    const cleared = buildEmptySnapshot({
      currency: snapshot.settings.currency,
      appLock: snapshot.settings.appLock,
      themeMode: snapshot.settings.themeMode,
      monthlyBudget: 0,
    });
    await replaceAllData(cleared);
    setSnapshot(cleared);
  }, [snapshot.settings.currency, snapshot.settings.appLock, snapshot.settings.themeMode]);

  const value: FinanceContextValue = {
    ready,
    snapshot,
    selectedMonth,
    activeMonthKeys,
    setSelectedMonthKey,
    monthTransactions,
    addTransaction,
    deleteTransaction,
    updateMonthlyBudget,
    updateCategoryLimit,
    addBill,
    updateBill,
    deleteBill,
    toggleBillPaid,
    setCurrency,
    setAppLock,
    setThemeMode,
    clearAllTransactions,
  };

  return (
    <FinanceContext.Provider value={value}>
      <ThemePreferenceContext.Provider value={snapshot.settings.themeMode || 'system'}>
        {children}
      </ThemePreferenceContext.Provider>
    </FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
