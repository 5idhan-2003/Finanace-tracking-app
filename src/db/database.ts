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

const WEB_STORAGE_KEY = 'kakei_finance_local_v1';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('kakei.db');
  }
  return dbPromise;
}

export function buildEmptySnapshot(overrides?: Partial<AppSettings>): FinanceSnapshot {
  return {
    settings: {
      currency: overrides?.currency ?? 'INR',
      monthlyBudget: overrides?.monthlyBudget ?? 0,
      appLock: overrides?.appLock ?? false,
      themeMode: overrides?.themeMode ?? 'system',
    },
    categoryLimits: {},
    bills: [],
    transactions: [],
  };
}

/* -------------------- Web localStorage Fallback -------------------- */
function readWebSnapshot(): FinanceSnapshot {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(WEB_STORAGE_KEY) : null;
    if (raw) return JSON.parse(raw) as FinanceSnapshot;
  } catch {}
  const empty = buildEmptySnapshot();
  writeWebSnapshot(empty);
  return empty;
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

  const initRow = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM kv_settings WHERE key = ?',
    ['initialized']
  );

  if (!initRow) {
    await replaceAllData(buildEmptySnapshot());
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

  const rawBudget = settingsMap.get('monthlyBudget');
  const parsedBudget = rawBudget !== undefined ? Number(rawBudget) : 0;

  const settings: AppSettings = {
    currency: (settingsMap.get('currency') as CurrencyCode) || 'INR',
    monthlyBudget: Number.isFinite(parsedBudget) && parsedBudget >= 0 ? parsedBudget : 0,
    appLock: settingsMap.get('appLock') === '1',
    themeMode: (settingsMap.get('themeMode') as ThemeMode) || 'system',
  };

  const limitRows = await db.getAllAsync<{ category: string; monthly_limit: number }>(
    'SELECT category, monthly_limit FROM category_limits'
  );
  const categoryLimits: Record<string, number> = {};
  for (const r of limitRows) {
    if (r.monthly_limit > 0) {
      categoryLimits[r.category] = r.monthly_limit;
    }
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
      if (limit > 0) {
        await db.runAsync('INSERT INTO category_limits (category, monthly_limit) VALUES (?, ?)', [cat, limit]);
      }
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
    if (limit > 0) snap.categoryLimits[category] = limit;
    else delete snap.categoryLimits[category];
    writeWebSnapshot(snap);
    return;
  }
  const db = await getDb();
  if (limit > 0) {
    await db.runAsync('INSERT OR REPLACE INTO category_limits (category, monthly_limit) VALUES (?, ?)', [
      category,
      limit,
    ]);
  } else {
    await db.runAsync('DELETE FROM category_limits WHERE category = ?', [category]);
  }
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
