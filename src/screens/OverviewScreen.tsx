import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { CategoryIcon } from '../components/CategoryIcon';
import { InsightsView } from '../components/InsightsView';
import { TransactionRow } from '../components/TransactionRow';
import { useFinance } from '../store/FinanceContext';
import { RADIUS, TABULAR, TYPE, useTheme } from '../theme/tokens';
import { TabKey, Transaction } from '../types/finance';
import { formatMoney, getCurrentMonthKey, getDaysRemainingInMonth } from '../utils/format';

interface OverviewScreenProps {
  onNavigate: (tab: TabKey) => void;
  onSelectTransaction: (tx: Transaction) => void;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Paper & Ink Editorial Home screen:
 * Continuous canvas, hairline section dividers, Option B summary (2-column Income/Spent + inline Safe/day).
 */
export function OverviewScreen({ onNavigate, onSelectTransaction }: OverviewScreenProps) {
  const theme = useTheme();
  const { snapshot, selectedMonth, monthTransactions } = useFinance();
  const [homeMode, setHomeMode] = useState<'summary' | 'insights'>('summary');
  const [chartRange, setChartRange] = useState<'7d' | '6m'>('7d');
  const [selectedSparkIdx, setSelectedSparkIdx] = useState(6);
  const [selectedMonthBarIdx, setSelectedMonthBarIdx] = useState(5);

  const currency = snapshot.settings.currency;
  const budget = snapshot.settings.monthlyBudget;

  const {
    income,
    spent,
    heroValue,
    hasBudgetCap,
    activeTotal,
    pct,
    daysLeft,
    safePerDay,
    isCurrentMonth,
  } = useMemo(() => {
    const inc = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const exp = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const hasCap = budget > 0;
    const base = hasCap ? budget : inc;
    const rem = base - exp;
    const p = base > 0 ? Math.round((exp / base) * 100) : 0;
    const { daysLeft: dLeft } = getDaysRemainingInMonth(selectedMonth.key);
    const safe = rem > 0 ? Math.floor(rem / dLeft) : 0;
    return {
      income: inc,
      spent: exp,
      heroValue: rem,
      hasBudgetCap: hasCap,
      activeTotal: base,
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
      const dt = new Date(yr, mo - 1, referenceDay - i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      const sum = snapshot.transactions
        .filter((t) => t.type === 'expense' && t.date === iso)
        .reduce((acc, t) => acc + t.amount, 0);
      list.push({
        iso,
        label: DAY_NAMES[dt.getDay()],
        dayNum: dt.getDate(),
        sum,
        isToday: i === 0 && isCurrentMonth,
      });
    }
    return list;
  }, [selectedMonth.key, snapshot.transactions, isCurrentMonth]);

  const maxSpark = Math.max(...sparkDays.map((d) => d.sum), 1);
  const activeSpark = sparkDays[selectedSparkIdx] ?? sparkDays[6];

  const sixMonths = useMemo(() => {
    const [yr, mo] = selectedMonth.key.split('-').map(Number);
    const list = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(yr, mo - 1 - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const short = d.toLocaleDateString('en-US', { month: 'short' });
      const sum = snapshot.transactions
        .filter((t) => t.type === 'expense' && t.date.startsWith(key))
        .reduce((acc, t) => acc + t.amount, 0);
      list.push({ key, short, sum });
    }
    return list;
  }, [selectedMonth.key, snapshot.transactions]);

  const maxSixMonth = Math.max(...sixMonths.map((m) => m.sum), 1);
  const activeMonthBar = sixMonths[selectedMonthBarIdx] ?? sixMonths[5];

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
      {/* Clean Paper & Ink Mode Switcher: Summary | Insights */}
      <View style={[styles.modeBar, { backgroundColor: theme.segmentTrack }]}>
        {(['summary', 'insights'] as const).map((m) => {
          const active = homeMode === m;
          return (
            <Pressable
              key={m}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                setHomeMode(m);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.modeBtn, active && { backgroundColor: theme.segmentSelected }]}
            >
              <Text
                style={[
                  TYPE.footnote,
                  { color: active ? theme.label : theme.label2, fontWeight: active ? '600' : '500' },
                ]}
              >
                {m === 'summary' ? 'Summary' : 'Insights'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {homeMode === 'insights' ? (
        <InsightsView onSelectTransaction={onSelectTransaction} />
      ) : (
        <View>
      {/* Hero Budget / Balance Section (Cardless Editorial) */}
      <View style={styles.heroSection}>
        <View style={styles.rowBetween}>
          <Text style={[TYPE.footnote, { color: theme.label2 }]}>
            {hasBudgetCap && heroValue < 0 ? 'Over monthly budget' : 'Remaining this month'}
          </Text>
          <Text style={[TYPE.footnote, TABULAR, { color: activeTotal > 0 && pct > 100 ? theme.dangerText : theme.label2 }]}>
            {isCurrentMonth ? `${daysLeft} days left` : `${selectedMonth.daysInMonth} days`}
          </Text>
        </View>

        <Text
          style={[TYPE.heroAmount, TABULAR, styles.heroAmount, { color: theme.label }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatMoney(heroValue, currency)}
        </Text>

        {activeTotal > 0 ? (
          <>
            <View style={[styles.track, { backgroundColor: theme.barTrack }]}>
              <View
                style={[
                  styles.trackFill,
                  { backgroundColor: theme.barFill, width: `${Math.min(100, Math.max(0, pct))}%` },
                ]}
              />
            </View>

            <View style={styles.barCaptionRow}>
              <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
                {hasBudgetCap
                  ? `${pct}% of ${formatMoney(budget, currency)}`
                  : `${pct}% of income`}
              </Text>
              <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
                {formatMoney(safePerDay, currency)} / day safe
              </Text>
            </View>
          </>
        ) : (
          <Pressable onPress={() => onNavigate('plan')} hitSlop={8}>
            <Text style={[TYPE.footnote, { color: theme.label2, fontWeight: '500' }]}>
              Log income or set a monthly cap in Plan →
            </Text>
          </Pressable>
        )}

        {/* Option B: Spacious 2-Column Income | Spent Split */}
        <View style={[styles.twoColRow, { borderTopColor: theme.separator }]}>
          <View style={styles.colCell}>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Income</Text>
            <Text
              style={[styles.colValue, TABULAR, { color: theme.label }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatMoney(income, currency, { signed: true })}
            </Text>
          </View>

          <View style={[styles.verticalDivider, { backgroundColor: theme.separator }]} />

          <View style={[styles.colCell, styles.colRight]}>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Spent</Text>
            <Text
              style={[styles.colValue, TABULAR, { color: theme.label }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatMoney(-spent, currency)}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* Spending Rhythm (7D | 6M switcher) */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.chartTitleGroup}>
            <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>
              {chartRange === '7d' ? 'Last 7 Days' : 'Last 6 Months'}
            </Text>
            <View style={[styles.miniRange, { backgroundColor: theme.segmentTrack }]}>
              {(['7d', '6m'] as const).map((r) => {
                const active = chartRange === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                      setChartRange(r);
                    }}
                    hitSlop={6}
                    style={[styles.miniRangeBtn, active && { backgroundColor: theme.segmentSelected }]}
                  >
                    <Text
                      style={[
                        TYPE.caption2,
                        { color: active ? theme.label : theme.label3, fontWeight: active ? '700' : '500' },
                      ]}
                    >
                      {r.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
            {chartRange === '7d'
              ? `${activeSpark.isToday ? 'Today' : `${activeSpark.label} ${activeSpark.dayNum}`} · ${formatMoney(activeSpark.sum, currency)}`
              : `${activeMonthBar.short} · ${formatMoney(activeMonthBar.sum, currency)}`}
          </Text>
        </View>

        {chartRange === '7d' ? (
          <View style={styles.sparkBars}>
            {sparkDays.map((d, idx) => {
              const h = d.sum === 0 ? 4 : Math.max(10, Math.round((d.sum / maxSpark) * 64));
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
                          backgroundColor: active ? theme.barFill : theme.fill,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.sparkDayWrap}>
                    <Text
                      style={[
                        styles.sparkDayLabel,
                        { color: active ? theme.label : theme.label2, fontWeight: active ? '600' : '500' },
                      ]}
                      numberOfLines={1}
                    >
                      {d.label}
                    </Text>
                    <Text
                      style={[
                        styles.sparkDateNum,
                        TABULAR,
                        { color: active ? theme.label : theme.label3, fontWeight: active ? '600' : '400' },
                      ]}
                      numberOfLines={1}
                    >
                      {d.dayNum}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.sparkBars}>
            {sixMonths.map((m, idx) => {
              const h = m.sum === 0 ? 4 : Math.max(10, Math.round((m.sum / maxSixMonth) * 64));
              const active = idx === selectedMonthBarIdx;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                    setSelectedMonthBarIdx(idx);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${m.short}: ${formatMoney(m.sum, currency)}`}
                  style={styles.sparkCol}
                >
                  <View style={styles.sparkBarWrap}>
                    <View
                      style={[
                        styles.sparkBar,
                        {
                          height: h,
                          backgroundColor: active ? theme.barFill : theme.fill,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.sparkDayWrap}>
                    <Text
                      style={[
                        styles.sparkDayLabel,
                        { color: active ? theme.label : theme.label2, fontWeight: active ? '600' : '500' },
                      ]}
                      numberOfLines={1}
                    >
                      {m.short}
                    </Text>
                    <Text style={[styles.sparkDateNum, { color: 'transparent' }]}>00</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* Top Categories */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>Top Categories</Text>
          <Pressable onPress={() => onNavigate('plan')} hitSlop={10}>
            <Text style={[TYPE.footnote, { color: theme.label2, fontWeight: '500' }]}>Edit Limits</Text>
          </Pressable>
        </View>

        {topCategories.length === 0 ? (
          <Text style={[TYPE.subhead, styles.emptyText, { color: theme.label2 }]}>
            No expenses logged for this month yet.
          </Text>
        ) : (
          topCategories.map(([cat, total], idx) => {
            const limit = snapshot.categoryLimits[cat];
            const share = spent > 0 ? Math.round((total / spent) * 100) : 0;
            const barPct = limit && limit > 0 ? Math.min(100, Math.round((total / limit) * 100)) : share;
            return (
              <View key={cat} style={[styles.catItem, idx > 0 && { marginTop: 14 }]}>
                <View style={styles.catTop}>
                  <View style={styles.catLeft}>
                    <CategoryIcon category={cat} color={theme.label2} size={16} />
                    <Text style={[TYPE.subhead, { color: theme.label }]} numberOfLines={1}>
                      {cat}
                    </Text>
                    <Text style={[TYPE.footnote, TABULAR, { color: theme.label3 }]}>
                      {share}%
                    </Text>
                  </View>
                  <Text
                    style={[TYPE.subhead, TABULAR, styles.catAmount, { color: theme.label }]}
                    numberOfLines={1}
                  >
                    {formatMoney(total, currency)}
                  </Text>
                </View>
                <View style={[styles.trackThin, { backgroundColor: theme.barTrack }]}>
                  <View style={[styles.trackFill, { backgroundColor: theme.barFill, width: `${barPct}%` }]} />
                </View>
              </View>
            );
          })
        )}
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* Recent Transactions */}
      <View style={styles.section}>
        <View style={[styles.sectionHeader, { marginBottom: 4 }]}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>Recent</Text>
          <Pressable onPress={() => onNavigate('ledger')} hitSlop={10}>
            <Text style={[TYPE.footnote, { color: theme.label2, fontWeight: '500' }]}>See All</Text>
          </Pressable>
        </View>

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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  modeBar: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    gap: 3,
    marginBottom: 14,
  },
  modeBtn: {
    flex: 1,
    minHeight: 34,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniRange: {
    flexDirection: 'row',
    padding: 2,
    borderRadius: 7,
    gap: 2,
  },
  miniRangeBtn: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
  },
  heroSection: {
    paddingTop: 6,
    paddingBottom: 22,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroAmount: {
    marginTop: 4,
    marginBottom: 14,
  },
  track: {
    height: 5,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  trackThin: {
    height: 3,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  barCaptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  twoColRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  colCell: {
    flex: 1,
    gap: 3,
  },
  colRight: {
    paddingLeft: 18,
  },
  verticalDivider: {
    width: StyleSheet.hairlineWidth,
    height: 34,
  },
  colValue: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  sectionDivider: {
    height: StyleSheet.hairlineWidth,
  },
  section: {
    paddingVertical: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sparkBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 102,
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
    width: 24,
    borderRadius: 5,
  },
  sparkDayWrap: {
    alignItems: 'center',
    gap: 1,
  },
  sparkDayLabel: {
    fontSize: 11,
    lineHeight: 14,
  },
  sparkDateNum: {
    fontSize: 10,
    lineHeight: 13,
  },
  catItem: {
    gap: 8,
  },
  catTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  catLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catAmount: {
    fontWeight: '600',
    flexShrink: 0,
  },
  emptyText: {
    paddingVertical: 20,
    fontWeight: '400',
  },
});
