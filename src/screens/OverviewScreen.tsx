import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { CategoryIcon } from '../components/CategoryIcon';
import { TransactionRow } from '../components/TransactionRow';
import { useFinance } from '../store/FinanceContext';
import { RADIUS, SPACE, TABULAR, TYPE, useTheme } from '../theme/tokens';
import { TabKey, Transaction } from '../types/finance';
import { formatMoney, getCurrentMonthKey, getDaysRemainingInMonth } from '../utils/format';

interface OverviewScreenProps {
  onNavigate: (tab: TabKey) => void;
  onSelectTransaction: (tx: Transaction) => void;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function OverviewScreen({ onNavigate, onSelectTransaction }: OverviewScreenProps) {
  const theme = useTheme();
  const { snapshot, selectedMonth, monthTransactions } = useFinance();
  const [selectedSparkIdx, setSelectedSparkIdx] = useState(6);

  const currency = snapshot.settings.currency;
  const budget = snapshot.settings.monthlyBudget;

  const { income, spent, remaining, pct, daysLeft, safePerDay, isCurrentMonth } = useMemo(() => {
    const inc = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const exp = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const rem = budget - exp;
    const p = budget > 0 ? Math.round((exp / budget) * 100) : 0;
    const { daysLeft: dLeft } = getDaysRemainingInMonth(selectedMonth.key);
    const safe = rem > 0 ? Math.floor(rem / dLeft) : 0;
    return {
      income: inc,
      spent: exp,
      remaining: rem,
      pct: p,
      daysLeft: dLeft,
      safePerDay: safe,
      isCurrentMonth: selectedMonth.key === getCurrentMonthKey(),
    };
  }, [monthTransactions, budget, selectedMonth.key]);

  const sparkDays = useMemo(() => {
    const [yr, mo] = selectedMonth.key.split('-').map(Number);
    const { referenceDay } = getDaysRemainingInMonth(selectedMonth.key);
    const list = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(yr, mo - 1, Math.max(1, referenceDay - i));
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      const sum = snapshot.transactions
        .filter((t) => t.type === 'expense' && t.date === iso)
        .reduce((acc, t) => acc + t.amount, 0);
      list.push({
        iso,
        label: DAY_NAMES[dt.getDay()],
        short: DAY_NAMES[dt.getDay()][0],
        sum,
        isToday: i === 0 && isCurrentMonth,
      });
    }
    return list;
  }, [selectedMonth.key, snapshot.transactions, isCurrentMonth]);

  const maxSpark = Math.max(...sparkDays.map((d) => d.sum), 1);
  const activeSpark = sparkDays[selectedSparkIdx] ?? sparkDays[6];

  const topCategories = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const t of monthTransactions) {
      if (t.type === 'expense') {
        totals[t.category] = (totals[t.category] || 0) + t.amount;
      }
    }
    return Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [monthTransactions]);

  const recent = monthTransactions.slice(0, 4);

  return (
    <View>
      {/* Hero Remaining Budget Card */}
      <View style={[styles.card, styles.heroCard, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
        <View style={styles.eyebrowRow}>
          <Text style={[TYPE.caption1, styles.eyebrowText, { color: theme.label2 }]}>
            {remaining >= 0 ? 'REMAINING BUDGET' : 'OVER MONTHLY BUDGET'}
          </Text>
          <View
            style={[
              styles.badge,
              { backgroundColor: pct > 100 ? theme.dangerBg : theme.fill2 },
            ]}
          >
            <Text
              style={[
                TYPE.caption2,
                TABULAR,
                { color: pct > 100 ? theme.dangerText : theme.label2 },
              ]}
            >
              {pct}% used
            </Text>
          </View>
        </View>

        <Text style={[TYPE.heroAmount, TABULAR, { color: theme.label }]} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(remaining, currency)}
        </Text>

        <View style={styles.heroSubRow}>
          <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
            {formatMoney(spent, currency)} of {formatMoney(budget, currency)} spent
          </Text>
          <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
            {isCurrentMonth ? `${daysLeft} days left` : `${selectedMonth.daysInMonth} days`}
          </Text>
        </View>

        <View style={[styles.track, { backgroundColor: theme.barTrack }]}>
          <View
            style={[
              styles.trackFill,
              { backgroundColor: theme.barFill, width: `${Math.min(100, Math.max(0, pct))}%` },
            ]}
          />
        </View>

        <View style={[styles.metricStrip, { borderTopColor: theme.separator }]}>
          <View style={styles.metricCell}>
            <Text style={[TYPE.caption1, { color: theme.label2, fontWeight: '400', letterSpacing: 0 }]}>
              Income
            </Text>
            <Text style={[TYPE.subhead, TABULAR, styles.metricVal, { color: theme.label }]} numberOfLines={1}>
              {formatMoney(income, currency, { signed: true })}
            </Text>
          </View>
          <View style={styles.metricCell}>
            <Text style={[TYPE.caption1, { color: theme.label2, fontWeight: '400', letterSpacing: 0 }]}>
              Spent
            </Text>
            <Text style={[TYPE.subhead, TABULAR, styles.metricVal, { color: theme.label }]} numberOfLines={1}>
              {formatMoney(-spent, currency)}
            </Text>
          </View>
          <View style={styles.metricCell}>
            <Text style={[TYPE.caption1, { color: theme.label2, fontWeight: '400', letterSpacing: 0 }]}>
              Safe / day
            </Text>
            <Text style={[TYPE.subhead, TABULAR, styles.metricVal, { color: theme.label }]} numberOfLines={1}>
              {formatMoney(safePerDay, currency)}
            </Text>
          </View>
        </View>
      </View>

      {/* 7-Day Monochrome Spend Rhythm */}
      <View style={[styles.card, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
        <View style={styles.sparkHeader}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>Last 7 Days</Text>
          <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
            {activeSpark.isToday ? 'Today' : activeSpark.label} · {formatMoney(activeSpark.sum, currency)}
          </Text>
        </View>

        <View style={styles.sparkBars}>
          {sparkDays.map((d, idx) => {
            const h = d.sum === 0 ? 5 : Math.max(10, Math.round((d.sum / maxSpark) * 62));
            const active = idx === selectedSparkIdx;
            return (
              <Pressable
                key={d.iso}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                  setSelectedSparkIdx(idx);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${d.label}: ${formatMoney(d.sum, currency)}`}
                style={styles.sparkCol}
              >
                <View style={styles.sparkBarWrap}>
                  <View
                    style={[
                      styles.sparkBar,
                      {
                        height: h,
                        backgroundColor: active || d.isToday ? theme.barFill : theme.fill,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    TYPE.caption2,
                    { color: active || d.isToday ? theme.label : theme.label2 },
                  ]}
                >
                  {d.short}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Top Categories */}
      <View style={styles.sectionHeader}>
        <Text style={[TYPE.footnote, styles.sectionTitle, { color: theme.label2 }]}>TOP CATEGORIES</Text>
        <Pressable onPress={() => onNavigate('plan')} hitSlop={10}>
          <Text style={[TYPE.footnote, { color: theme.label, fontWeight: '500' }]}>Edit Limits</Text>
        </Pressable>
      </View>

      <View style={[styles.listCard, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
        {topCategories.length === 0 ? (
          <Text style={[TYPE.subhead, styles.emptyText, { color: theme.label2 }]}>
            No expenses logged for this month yet.
          </Text>
        ) : (
          topCategories.map(([cat, total], idx) => {
            const limit = snapshot.categoryLimits[cat] || Math.max(total, 5000);
            const barPct = Math.min(100, Math.round((total / limit) * 100));
            const share = spent > 0 ? Math.round((total / spent) * 100) : 0;
            return (
              <View key={cat}>
                {idx > 0 && <View style={[styles.innerDivider, { backgroundColor: theme.separator }]} />}
                <View style={styles.catItem}>
                  <View style={styles.catTop}>
                    <View style={styles.catLeft}>
                      <CategoryIcon category={cat} color={theme.label} size={16} />
                      <Text style={[TYPE.subhead, { color: theme.label }]}>{cat}</Text>
                    </View>
                    <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
                      <Text style={{ color: theme.label, fontWeight: '600' }}>{formatMoney(total, currency)}</Text> · {share}%
                    </Text>
                  </View>
                  <View style={[styles.trackThin, { backgroundColor: theme.barTrack }]}>
                    <View style={[styles.trackFill, { backgroundColor: theme.barFill, width: `${barPct}%` }]} />
                  </View>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Recent Transactions */}
      <View style={styles.sectionHeader}>
        <Text style={[TYPE.footnote, styles.sectionTitle, { color: theme.label2 }]}>RECENT</Text>
        <Pressable onPress={() => onNavigate('ledger')} hitSlop={10}>
          <Text style={[TYPE.footnote, { color: theme.label, fontWeight: '500' }]}>See All</Text>
        </Pressable>
      </View>

      <View style={[styles.listCard, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
        {recent.length === 0 ? (
          <Text style={[TYPE.subhead, styles.emptyText, { color: theme.label2 }]}>
            Tap + below to log your first entry.
          </Text>
        ) : (
          recent.map((tx, idx) => (
            <TransactionRow
              key={tx.id}
              transaction={tx}
              currency={currency}
              showDivider={idx > 0}
              onPress={onSelectTransaction}
            />
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    marginBottom: 14,
  },
  heroCard: {
    padding: 20,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  eyebrowText: {
    letterSpacing: 0.5,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  heroSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 14,
  },
  track: {
    height: 6,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  trackThin: {
    height: 4,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  metricStrip: {
    flexDirection: 'row',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  metricCell: {
    flex: 1,
    gap: 3,
  },
  metricVal: {
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  sparkHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sparkBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 88,
  },
  sparkCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
    gap: 6,
  },
  sparkBarWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sparkBar: {
    width: 22,
    borderRadius: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingTop: 6,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  listCard: {
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: 16,
  },
  innerDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: SPACE[4],
  },
  catItem: {
    paddingHorizontal: SPACE[4],
    paddingVertical: 13,
    gap: 8,
  },
  catTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    textAlign: 'center',
    fontWeight: '400',
  },
});
