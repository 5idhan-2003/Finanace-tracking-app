import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Search } from 'lucide-react-native';
import { TransactionRow } from '../components/TransactionRow';
import { useFinance } from '../store/FinanceContext';
import { RADIUS, TABULAR, TYPE, useTheme } from '../theme/tokens';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, Transaction } from '../types/finance';
import { formatHumanDate, formatMoney } from '../utils/format';

interface LedgerScreenProps {
  onSelectTransaction: (tx: Transaction) => void;
}

const ALL_CATEGORIES = ['All', ...Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]))];

export function LedgerScreen({ onSelectTransaction }: LedgerScreenProps) {
  const theme = useTheme();
  const { snapshot, monthTransactions } = useFinance();
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [catFilter, setCatFilter] = useState('All');
  const [query, setQuery] = useState('');

  const currency = snapshot.settings.currency;

  const grouped = useMemo(() => {
    let list = monthTransactions;
    if (typeFilter !== 'all') list = list.filter((t) => t.type === typeFilter);
    if (catFilter !== 'All') list = list.filter((t) => t.category === catFilter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (t) =>
          (t.note || '').toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
      );
    }

    const map = new Map<string, Transaction[]>();
    for (const tx of list) {
      const bucket = map.get(tx.date) ?? [];
      bucket.push(tx);
      map.set(tx.date, bucket);
    }
    return Array.from(map.entries());
  }, [monthTransactions, typeFilter, catFilter, query]);

  return (
    <View style={styles.root}>
      {/* Segmented Control */}
      <View style={[styles.segmented, { backgroundColor: theme.segmentTrack }]}>
        {(['all', 'expense', 'income'] as const).map((mode) => {
          const active = mode === typeFilter;
          const label = mode === 'all' ? 'All' : mode === 'expense' ? 'Expenses' : 'Income';
          return (
            <Pressable
              key={mode}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                setTypeFilter(mode);
              }}
              style={[styles.segmentBtn, active && { backgroundColor: theme.segmentSelected }]}
            >
              <Text
                style={[
                  TYPE.footnote,
                  { color: active ? theme.label : theme.label2, fontWeight: active ? '600' : '500' },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Search Field */}
      <View style={[styles.searchBox, { backgroundColor: theme.fill2 }]}>
        <Search size={16} color={theme.label2} strokeWidth={2} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notes or category"
          placeholderTextColor={theme.placeholder}
          clearButtonMode="while-editing"
          style={[styles.searchInput, { color: theme.label }]}
        />
      </View>

      {/* Category Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {ALL_CATEGORIES.map((cat) => {
          const active = cat === catFilter;
          return (
            <Pressable
              key={cat}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                setCatFilter(cat);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.accentFill : 'transparent',
                  borderColor: active ? 'transparent' : theme.separatorStrong,
                },
              ]}
            >
              <Text
                style={[
                  TYPE.footnote,
                  { color: active ? theme.accentOnFill : theme.label, fontWeight: '500' },
                ]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Date-Grouped Editorial Ledger */}
      {grouped.length === 0 ? (
        <Text style={[TYPE.subhead, styles.emptyText, { color: theme.label2 }]}>
          No matching entries found.
        </Text>
      ) : (
        grouped.map(([date, items], gIdx) => {
          const dayNet = items.reduce(
            (sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount),
            0
          );
          return (
            <View
              key={date}
              style={[
                styles.groupBlock,
                gIdx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.separator },
              ]}
            >
              <View style={styles.groupHeader}>
                <Text style={[TYPE.footnote, styles.groupTitle, { color: theme.label2 }]}>
                  {formatHumanDate(date)}
                </Text>
                <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
                  {formatMoney(dayNet, currency, { signed: true })}
                </Text>
              </View>
              {items.map((tx, idx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  currency={currency}
                  showDivider={idx > 0}
                  onPress={onSelectTransaction}
                />
              ))}
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingTop: 4,
  },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    gap: 3,
    marginBottom: 10,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 34,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    minHeight: 42,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  chipsRow: {
    gap: 7,
    paddingBottom: 16,
  },
  chip: {
    minHeight: 34,
    paddingHorizontal: 13,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupBlock: {
    paddingTop: 16,
    paddingBottom: 8,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  groupTitle: {
    fontWeight: '600',
  },
  emptyText: {
    paddingVertical: 40,
    textAlign: 'center',
    fontWeight: '400',
  },
});
