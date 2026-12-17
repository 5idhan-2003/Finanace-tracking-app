import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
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
import { getCurrentMonthKey } from '../utils/format';

const WEB_STORAGE_KEY = 'kakei_finance_sqlite_fallback_v1';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('kakei.db');
  }
  return dbPromise;
}

export function buildSeedSnapshot(): FinanceSnapshot {
  const monthKey = getCurrentMonthKey();
  const [yr, mo] = monthKey.split('-').map(Number);
  const today = new Date().getDate();
  const day = (offset: number) => {
    const d = Math.max(1, today - offset);
    return `${yr}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  const prevDate = new Date(yr, mo - 2, 1);
  const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
  const prev2Date = new Date(yr, mo - 3, 1);
  const prev2MonthKey = `${prev2Date.getFullYear()}-${String(prev2Date.getMonth() + 1).padStart(2, '0')}`;
  const prev3Date = new Date(yr, mo - 4, 1);
  const prev3MonthKey = `${prev3Date.getFullYear()}-${String(prev3Date.getMonth() + 1).padStart(2, '0')}`;
  const now = Date.now();

  return {
    settings: {
      currency: 'INR',
      monthlyBudget: 60000,
      appLock: false,
      themeMode: 'system',
    },
    categoryLimits: {
      Food: 12000,
      Groceries: 9000,
      Bills: 24000,
      Transport: 5000,
      Coffee: 3000,
      Shopping: 7000,
    },
    bills: [
      { id: 'b1', name: 'Apartment Rent', amount: 18000, dueDay: 1, paidMonths: [prevMonthKey, monthKey] },
      { id: 'b2', name: 'Fiber Broadband', amount: 1199, dueDay: 10, paidMonths: [prevMonthKey, monthKey] },
      { id: 'b3', name: 'Gym Membership', amount: 2500, dueDay: 20, paidMonths: [prevMonthKey] },
      { id: 'b4', name: 'Cloud & Music', amount: 349, dueDay: 25, paidMonths: [prevMonthKey] },
    ],
    transactions: [
      { id: 't1', type: 'income', amount: 95000, category: 'Salary', note: 'Monthly salary', date: `${monthKey}-01`, createdAt: now - 120000 },
      { id: 't2', type: 'expense', amount: 18000, category: 'Bills', note: 'Apartment Rent', date: `${monthKey}-01`, createdAt: now - 110000 },
      { id: 't3', type: 'expense', amount: 1199, category: 'Bills', note: 'Fiber Broadband', date: day(6), createdAt: now - 100000 },
      { id: 't4', type: 'expense', amount: 2480, category: 'Groceries', note: 'Weekly market & fruits', date: day(5), createdAt: now - 90000 },
      { id: 't5', type: 'expense', amount: 640, category: 'Transport', note: 'Airport cab share', date: day(4), createdAt: now - 80000 },
      { id: 't6', type: 'expense', amount: 1850, category: 'Food', note: 'Ramen dinner with friends', date: day(3), createdAt: now - 70000 },
      { id: 't7', type: 'expense', amount: 320, category: 'Coffee', note: 'Pour-over & croissant', date: day(2), createdAt: now - 60000 },
      { id: 't8', type: 'expense', amount: 3100, category: 'Shopping', note: 'Minimal desk lamp', date: day(2), createdAt: now - 55000 },
      { id: 't9', type: 'expense', amount: 1420, category: 'Groceries', note: 'Oats, milk, greens', date: day(1), createdAt: now - 40000 },
      { id: 't10', type: 'expense', amount: 890, category: 'Food', note: 'Lunch bowl', date: day(1), createdAt: now - 35000 },
      { id: 't11', type: 'expense', amount: 280, category: 'Coffee', note: 'Iced americano', date: day(0), createdAt: now - 20000 },
      { id: 't12', type: 'expense', amount: 740, category: 'Food', note: 'Sourdough & sushi box', date: day(0), createdAt: now - 10000 },
      { id: 't13', type: 'income', amount: 95000, category: 'Salary', note: 'Previous month salary', date: `${prevMonthKey}-01`, createdAt: now - 200000 },
      { id: 't14', type: 'expense', amount: 18000, category: 'Bills', note: 'Apartment Rent', date: `${prevMonthKey}-01`, createdAt: now - 190000 },
      { id: 't15', type: 'expense', amount: 11200, category: 'Food', note: 'Dining & meals', date: `${prevMonthKey}-14`, createdAt: now - 180000 },
      { id: 't16', type: 'expense', amount: 7400, category: 'Groceries', note: 'Monthly groceries', date: `${prevMonthKey}-10`, createdAt: now - 175000 },
      { id: 't17', type: 'income', amount: 95000, category: 'Salary', note: 'Monthly salary', date: `${prev2MonthKey}-01`, createdAt: now - 250000 },
      { id: 't18', type: 'expense', amount: 44800, category: 'Bills', note: 'Rent, utilities & essentials', date: `${prev2MonthKey}-08`, createdAt: now - 240000 },
      { id: 't19', type: 'income', amount: 92000, category: 'Salary', note: 'Monthly salary', date: `${prev3MonthKey}-01`, createdAt: now - 300000 },
      { id: 't20', type: 'expense', amount: 39200, category: 'Bills', note: 'Rent & monthly expenses', date: `${prev3MonthKey}-12`, createdAt: now - 290000 },
    ],
  };
}

/* -------------------- Web localStorage Fallback -------------------- */
function readWebSnapshot(): FinanceSnapshot {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(WEB_STORAGE_KEY) : null;
    if (raw) return JSON.parse(raw) as FinanceSnapshot;
  } catch {}
  const seed = buildSeedSnapshot();
  writeWebSnapshot(seed);
  return seed;
}

function writeWebSnapshot(snap: FinanceSnapshot): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(snap));
    }
  } catch {}
}

/* -------------------- SQLite Schema & Initialization -------------------- */
export async function initDatabase(): Promise<FinanceSnapshot> {
  if (Platform.OS === 'web') {
    return readWebSnapshot();
  }

  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS kv_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      note TEXT NOT NULL,
      date TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      amount REAL NOT NULL,
      due_day INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bill_payments (
      bill_id TEXT NOT NULL,
      month_key TEXT NOT NULL,
      PRIMARY KEY (bill_id, month_key)
    );
    CREATE TABLE IF NOT EXISTS category_limits (
      category TEXT PRIMARY KEY NOT NULL,
      monthly_limit REAL NOT NULL
    );
  `);

  const seededRow = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM kv_settings WHERE key = ?',
    ['initialized']
  );

  if (!seededRow) {
    await replaceAllData(buildSeedSnapshot());
  }

  return loadSnapshot();
}

export async function loadSnapshot(): Promise<FinanceSnapshot> {
  if (Platform.OS === 'web') {
    return readWebSnapshot();
  }

  const db = await getDb();
  const settingsRows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM kv_settings'
  );
  const settingsMap = new Map(settingsRows.map((r) => [r.key, r.value]));

  const settings: AppSettings = {
    currency: (settingsMap.get('currency') as CurrencyCode) || 'INR',
    monthlyBudget: Number(settingsMap.get('monthlyBudget')) || 60000,
    appLock: settingsMap.get('appLock') === '1',
    themeMode: (settingsMap.get('themeMode') as ThemeMode) || 'system',
  };

  const limitRows = await db.getAllAsync<{ category: string; monthly_limit: number }>(
    'SELECT category, monthly_limit FROM category_limits'
  );
  const categoryLimits: Record<string, number> = {};
  for (const r of limitRows) {
    categoryLimits[r.category] = r.monthly_limit;
  }

  const billRows = await db.getAllAsync<{ id: string; name: string; amount: number; due_day: number }>(
    'SELECT id, name, amount, due_day FROM bills ORDER BY due_day ASC, name ASC'
  );
  const paymentRows = await db.getAllAsync<{ bill_id: string; month_key: string }>(
    'SELECT bill_id, month_key FROM bill_payments'
  );
  const paidByBill = new Map<string, string[]>();
  for (const p of paymentRows) {
    const arr = paidByBill.get(p.bill_id) ?? [];
    arr.push(p.month_key);
    paidByBill.set(p.bill_id, arr);
  }

  const bills: RecurringBill[] = billRows.map((b) => ({
    id: b.id,
    name: b.name,
    amount: b.amount,
    dueDay: b.due_day,
    paidMonths: paidByBill.get(b.id) ?? [],
  }));

  const txRows = await db.getAllAsync<{
    id: string;
    type: string;
    amount: number;
    category: string;
    note: string;
    date: string;
    created_at: number;
  }>('SELECT id, type, amount, category, note, date, created_at FROM transactions ORDER BY date DESC, created_at DESC');

  const transactions: Transaction[] = txRows.map((t) => ({
    id: t.id,
    type: t.type as TransactionType,
    amount: t.amount,
    category: t.category as CategoryName,
    note: t.note,
    date: t.date,
    createdAt: t.created_at,
  }));

  return { settings, categoryLimits, bills, transactions };
}

export async function replaceAllData(snap: FinanceSnapshot): Promise<void> {
  if (Platform.OS === 'web') {
    writeWebSnapshot(snap);
    return;
  }

  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM kv_settings;
      DELETE FROM transactions;
      DELETE FROM bills;
      DELETE FROM bill_payments;
      DELETE FROM category_limits;
    `);

    await db.runAsync('INSERT INTO kv_settings (key, value) VALUES (?, ?)', ['initialized', '1']);
    await db.runAsync('INSERT INTO kv_settings (key, value) VALUES (?, ?)', ['currency', snap.settings.currency]);
    await db.runAsync('INSERT INTO kv_settings (key, value) VALUES (?, ?)', [
      'monthlyBudget',
      String(snap.settings.monthlyBudget),
    ]);
    await db.runAsync('INSERT INTO kv_settings (key, value) VALUES (?, ?)', [
      'appLock',
      snap.settings.appLock ? '1' : '0',
    ]);
    await db.runAsync('INSERT INTO kv_settings (key, value) VALUES (?, ?)', [
      'themeMode',
      snap.settings.themeMode || 'system',
    ]);

    for (const [cat, limit] of Object.entries(snap.categoryLimits)) {
      await db.runAsync('INSERT INTO category_limits (category, monthly_limit) VALUES (?, ?)', [cat, limit]);
    }

    for (const b of snap.bills) {
      await db.runAsync('INSERT INTO bills (id, name, amount, due_day) VALUES (?, ?, ?, ?)', [
        b.id,
        b.name,
        b.amount,
        b.dueDay,
      ]);
      for (const mk of b.paidMonths) {
        await db.runAsync('INSERT OR IGNORE INTO bill_payments (bill_id, month_key) VALUES (?, ?)', [b.id, mk]);
      }
    }

    for (const t of snap.transactions) {
      await db.runAsync(
        'INSERT INTO transactions (id, type, amount, category, note, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [t.id, t.type, t.amount, t.category, t.note, t.date, t.createdAt]
      );
    }
  });
}

export async function dbInsertTransaction(tx: Transaction): Promise<void> {
  if (Platform.OS === 'web') {
    const snap = readWebSnapshot();
    snap.transactions = [tx, ...snap.transactions];
    writeWebSnapshot(snap);
    return;
  }
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO transactions (id, type, amount, category, note, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [tx.id, tx.type, tx.amount, tx.category, tx.note, tx.date, tx.createdAt]
  );
}

export async function dbDeleteTransaction(id: string): Promise<void> {
  if (Platform.OS === 'web') {
    const snap = readWebSnapshot();
    snap.transactions = snap.transactions.filter((t) => t.id !== id);
    writeWebSnapshot(snap);
    return;
  }
  const db = await getDb();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}

export async function dbSaveSetting(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    const snap = readWebSnapshot();
    if (key === 'currency') snap.settings.currency = value as CurrencyCode;
    if (key === 'monthlyBudget') snap.settings.monthlyBudget = Number(value);
    if (key === 'appLock') snap.settings.appLock = value === '1';
    if (key === 'themeMode') snap.settings.themeMode = value as ThemeMode;
    writeWebSnapshot(snap);
    return;
  }
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO kv_settings (key, value) VALUES (?, ?)', [key, value]);
}

export async function dbSaveCategoryLimit(category: string, limit: number): Promise<void> {
  if (Platform.OS === 'web') {
    const snap = readWebSnapshot();
    snap.categoryLimits[category] = limit;
    writeWebSnapshot(snap);
    return;
  }
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO category_limits (category, monthly_limit) VALUES (?, ?)', [
    category,
    limit,
  ]);
}

export async function dbInsertBill(bill: RecurringBill): Promise<void> {
  if (Platform.OS === 'web') {
    const snap = readWebSnapshot();
    snap.bills.push(bill);
    writeWebSnapshot(snap);
    return;
  }
  const db = await getDb();
  await db.runAsync('INSERT INTO bills (id, name, amount, due_day) VALUES (?, ?, ?, ?)', [
    bill.id,
    bill.name,
    bill.amount,
    bill.dueDay,
  ]);
}

export async function dbUpdateBill(bill: {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
}): Promise<void> {
  if (Platform.OS === 'web') {
    const snap = readWebSnapshot();
    snap.bills = snap.bills.map((b) =>
      b.id === bill.id ? { ...b, name: bill.name, amount: bill.amount, dueDay: bill.dueDay } : b
    );
    writeWebSnapshot(snap);
    return;
  }
  const db = await getDb();
  await db.runAsync('UPDATE bills SET name = ?, amount = ?, due_day = ? WHERE id = ?', [
    bill.name,
    bill.amount,
    bill.dueDay,
    bill.id,
  ]);
}

export async function dbDeleteBill(billId: string): Promise<void> {
  if (Platform.OS === 'web') {
    const snap = readWebSnapshot();
    snap.bills = snap.bills.filter((b) => b.id !== billId);
    writeWebSnapshot(snap);
    return;
  }
  const db = await getDb();
  await db.runAsync('DELETE FROM bill_payments WHERE bill_id = ?', [billId]);
  await db.runAsync('DELETE FROM bills WHERE id = ?', [billId]);
}

export async function dbSetBillPaid(billId: string, monthKey: string, paid: boolean): Promise<void> {
  if (Platform.OS === 'web') {
    const snap = readWebSnapshot();
    const target = snap.bills.find((b) => b.id === billId);
    if (target) {
      if (paid && !target.paidMonths.includes(monthKey)) target.paidMonths.push(monthKey);
      if (!paid) target.paidMonths = target.paidMonths.filter((m) => m !== monthKey);
    }
    writeWebSnapshot(snap);
    return;
  }
  const db = await getDb();
  if (paid) {
    await db.runAsync('INSERT OR IGNORE INTO bill_payments (bill_id, month_key) VALUES (?, ?)', [billId, monthKey]);
  } else {
    await db.runAsync('DELETE FROM bill_payments WHERE bill_id = ? AND month_key = ?', [billId, monthKey]);
  }
}
