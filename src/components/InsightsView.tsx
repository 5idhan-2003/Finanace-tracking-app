import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';
import { CategoryIcon } from './CategoryIcon';
import { TransactionRow } from './TransactionRow';
import { useFinance } from '../store/FinanceContext';
import { RADIUS, TABULAR, TYPE, useTheme } from '../theme/tokens';
import { Transaction } from '../types/finance';
import { formatMoney, getCurrentMonthKey, getDaysRemainingInMonth } from '../utils/format';

interface InsightsViewProps {
  onSelectTransaction: (tx: Transaction) => void;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function InsightsView({ onSelectTransaction }: InsightsViewProps) {
  const theme = useTheme();
  const { snapshot, selectedMonth, monthTransactions } = useFinance();
  const [chartWidth, setChartWidth] = useState(320);
  const [selectedHeatDay, setSelectedHeatDay] = useState<number | null>(null);
  const [selectedTrendIdx, setSelectedTrendIdx] = useState(5);

  const currency = snapshot.settings.currency;
  const budget = snapshot.settings.monthlyBudget;
  const [yr, mo] = selectedMonth.key.split('-').map(Number);
  const currentMonthKey = getCurrentMonthKey();
  const isCurrentMonth = selectedMonth.key === currentMonthKey;
  const isFutureMonth = selectedMonth.key > currentMonthKey;
  const { referenceDay, totalDays } = getDaysRemainingInMonth(selectedMonth.key);

  /* -------------------- 1. Core Summary & Projection -------------------- */
  const metrics = useMemo(() => {
    const income = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const spent = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);

    const elapsedDays = isFutureMonth ? 0 : Math.max(1, referenceDay);
    const avgPerDay = elapsedDays > 0 ? Math.round(spent / elapsedDays) : 0;
    const projectedEnd = isCurrentMonth ? Math.round(avgPerDay * totalDays) : spent;
    const projectedDelta = budget - projectedEnd;
    const savingsRate = income > 0 ? Math.round(((income - spent) / income) * 100) : null;

    // Daily spend map for this month
    const dailyTotals = new Map<number, number>();
    const dailyTxs = new Map<number, Transaction[]>();
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      const d = Number(tx.date.slice(8, 10));
      dailyTotals.set(d, (dailyTotals.get(d) || 0) + tx.amount);
      const arr = dailyTxs.get(d) ?? [];
      arr.push(tx);
      dailyTxs.set(d, arr);
    }

    let noSpendDays = 0;
    for (let d = 1; d <= elapsedDays; d++) {
      if (!dailyTotals.has(d)) noSpendDays++;
    }

    return {
      income,
      spent,
      elapsedDays,
      avgPerDay,
      projectedEnd,
      projectedDelta,
      savingsRate,
      dailyTotals,
      dailyTxs,
      noSpendDays,
    };
  }, [monthTransactions, budget, isCurrentMonth, isFutureMonth, referenceDay, totalDays]);

  /* -------------------- 2. Budget Pace Curve Data -------------------- */
  const paceChart = useMemo(() => {
    const h = 132;
    const padTop = 10;
    const padBottom = 10;
    const innerH = h - padTop - padBottom;
    const w = Math.max(200, chartWidth);

    const cumulative: { day: number; value: number }[] = [];
    let running = 0;
    for (let d = 1; d <= metrics.elapsedDays; d++) {
      running += metrics.dailyTotals.get(d) || 0;
      cumulative.push({ day: d, value: running });
    }

    const maxY = Math.max(budget, running, 1) * 1.08;
    const toX = (day: number) => ((day - 1) / Math.max(1, totalDays - 1)) * w;
    const toY = (val: number) => padTop + innerH - (val / maxY) * innerH;

    const idealEndY = toY(budget);
    const idealStartY = toY(0);

    const linePts = cumulative.map((pt) => `${toX(pt.day).toFixed(1)},${toY(pt.value).toFixed(1)}`);
    const lastPt = cumulative[cumulative.length - 1];

    let areaPath = '';
    if (cumulative.length > 0) {
      const startX = toX(cumulative[0].day).toFixed(1);
      const baseY = (padTop + innerH).toFixed(1);
      const endX = toX(lastPt.day).toFixed(1);
      areaPath = `M ${startX} ${baseY} L ${linePts.join(' L ')} L ${endX} ${baseY} Z`;
    }

    return {
      height: h,
      width: w,
      idealStartY,
      idealEndY,
      pointsStr: linePts.join(' '),
      areaPath,
      lastX: lastPt ? toX(lastPt.day) : 0,
      lastY: lastPt ? toY(lastPt.value) : idealStartY,
      hasData: cumulative.length > 0,
    };
  }, [chartWidth, metrics.elapsedDays, metrics.dailyTotals, budget, totalDays]);

  /* -------------------- 3. Monthly Calendar Heatmap -------------------- */
  const heatmap = useMemo(() => {
    // Monday-first offset: JS getDay() returns 0=Sun..6=Sat -> Mon=0..Sun=6
    const firstWeekday = (new Date(yr, mo - 1, 1).getDay() + 6) % 7;
    const values = Array.from(metrics.dailyTotals.values());
    const maxDaySpend = Math.max(...values, 1);

    const cells: ({ empty: true; key: string } | {
      empty: false;
      key: string;
      day: number;
      amount: number;
      level: 0 | 1 | 2 | 3;
      isFuture: boolean;
      isToday: boolean;
    })[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ empty: true, key: `pad_${i}` });
    }
    for (let d = 1; d <= totalDays; d++) {
      const amount = metrics.dailyTotals.get(d) || 0;
      const isFuture = isFutureMonth || (isCurrentMonth && d > referenceDay);
      let level: 0 | 1 | 2 | 3 = 0;
      if (amount > 0) {
        const ratio = amount / maxDaySpend;
        level = ratio > 0.65 ? 3 : ratio > 0.28 ? 2 : 1;
      }
      cells.push({
        empty: false,
        key: `d_${d}`,
        day: d,
        amount,
        level,
        isFuture,
        isToday: isCurrentMonth && d === referenceDay,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ empty: true, key: `trail_${cells.length}` });
    }
    return cells;
  }, [yr, mo, totalDays, metrics.dailyTotals, isCurrentMonth, isFutureMonth, referenceDay]);

  const activeHeatDay = selectedHeatDay ?? (isCurrentMonth ? referenceDay : null);
  const activeHeatTxs = activeHeatDay ? metrics.dailyTxs.get(activeHeatDay) ?? [] : [];
  const activeHeatAmount = activeHeatDay ? metrics.dailyTotals.get(activeHeatDay) ?? 0 : 0;

  /* -------------------- 4. Rolling 6-Month Spend & Savings Trend -------------------- */
  const sixMonths = useMemo(() => {
    const list = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(yr, mo - 1 - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const short = d.toLocaleDateString('en-US', { month: 'short' });
      const txs = snapshot.transactions.filter((t) => t.date.startsWith(key));
      const spent = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const savedPct = income > 0 ? Math.max(0, Math.round(((income - spent) / income) * 100)) : null;
      list.push({ key, short, spent, income, savedPct });
    }
    return list;
  }, [yr, mo, snapshot.transactions]);

  const maxSixMonth = Math.max(...sixMonths.map((m) => m.spent), 1);
  const activeTrend = sixMonths[selectedTrendIdx] ?? sixMonths[5];

  /* -------------------- 5. Month-over-Month Category Deltas & Top Spends -------------------- */
  const prevMonthKey = useMemo(() => {
    const d = new Date(yr, mo - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, [yr, mo]);

  const categoryDeltas = useMemo(() => {
    const currMap: Record<string, number> = {};
    const prevMap: Record<string, number> = {};

    for (const t of monthTransactions) {
      if (t.type === 'expense') currMap[t.category] = (currMap[t.category] || 0) + t.amount;
    }
    for (const t of snapshot.transactions) {
      if (t.type === 'expense' && t.date.startsWith(prevMonthKey)) {
        prevMap[t.category] = (prevMap[t.category] || 0) + t.amount;
      }
    }

    return Object.entries(currMap)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, curr]) => {
        const prev = prevMap[cat] || 0;
        let deltaLabel = 'New';
        let isUp = false;
        if (prev > 0) {
          const pctChange = Math.round(((curr - prev) / prev) * 100);
          if (pctChange === 0) deltaLabel = 'Same';
          else if (pctChange > 0) {
            deltaLabel = `↑ ${pctChange}%`;
            isUp = true;
          } else {
            deltaLabel = `↓ ${Math.abs(pctChange)}%`;
          }
        }
        return { cat, curr, prev, deltaLabel, isUp };
      });
  }, [monthTransactions, snapshot.transactions, prevMonthKey]);

  const largestExpenses = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === 'expense')
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 3),
    [monthTransactions]
  );

  const handleChartLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - chartWidth) > 2) setChartWidth(w);
  };

  const getHeatColor = (level: 0 | 1 | 2 | 3, isFuture: boolean) => {
    if (isFuture) return 'transparent';
    if (level === 0) return theme.fill2;
    if (level === 1) return theme.isDark ? 'rgba(245,245,247,0.26)' : 'rgba(17,17,17,0.22)';
    if (level === 2) return theme.isDark ? 'rgba(245,245,247,0.58)' : 'rgba(17,17,17,0.55)';
    return theme.barFill;
  };

  return (
    <View>
      {/* 1. Key Pulse 2x2 Strip */}
      <View style={styles.pulseSection}>
        <View style={styles.pulseRow}>
          <View style={styles.pulseCell}>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Avg / day</Text>
            <Text style={[styles.pulseVal, TABULAR, { color: theme.label }]}>
              {formatMoney(metrics.avgPerDay, currency)}
            </Text>
          </View>
          <View style={[styles.vDivider, { backgroundColor: theme.separator }]} />
          <View style={[styles.pulseCell, styles.pulseRight]}>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Savings rate</Text>
            <Text style={[styles.pulseVal, TABULAR, { color: theme.label }]}>
              {metrics.savingsRate !== null ? `${metrics.savingsRate}%` : '—'}
            </Text>
          </View>
        </View>

        <View style={[styles.hDivider, { backgroundColor: theme.separator }]} />

        <View style={styles.pulseRow}>
          <View style={styles.pulseCell}>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>No-spend days</Text>
            <Text style={[styles.pulseVal, TABULAR, { color: theme.label }]}>
              {metrics.noSpendDays} {metrics.noSpendDays === 1 ? 'day' : 'days'}
            </Text>
          </View>
          <View style={[styles.vDivider, { backgroundColor: theme.separator }]} />
          <View style={[styles.pulseCell, styles.pulseRight]}>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>
              {isCurrentMonth ? 'Projected end' : 'Month total'}
            </Text>
            <Text
              style={[
                styles.pulseVal,
                TABULAR,
                { color: budget > 0 && metrics.projectedDelta < 0 ? theme.dangerText : theme.label },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatMoney(metrics.projectedEnd, currency)}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* 2. Budget Pace Curve (Actual vs Ideal) */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>Budget Pace</Text>
          <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
            {budget > 0 ? `Cap · ${formatMoney(budget, currency)}` : 'No cap set'}
          </Text>
        </View>

        <View onLayout={handleChartLayout} style={styles.svgBox}>
          <Svg width={paceChart.width} height={paceChart.height}>
            {/* Subtle baseline */}
            <Line
              x1={0}
              y1={paceChart.idealStartY}
              x2={paceChart.width}
              y2={paceChart.idealStartY}
              stroke={theme.separator}
              strokeWidth={1}
            />
            {/* Ideal pace dotted diagonal (only when budget cap is set) */}
            {budget > 0 && (
              <Line
                x1={0}
                y1={paceChart.idealStartY}
                x2={paceChart.width}
                y2={paceChart.idealEndY}
                stroke={theme.label3}
                strokeWidth={1.25}
                strokeDasharray="4 4"
              />
            )}
            {/* Actual spend soft fill & solid ink line */}
            {paceChart.hasData && (
              <>
                <Path d={paceChart.areaPath} fill={theme.barFill} opacity={0.07} />
                <Polyline
                  points={paceChart.pointsStr}
                  fill="none"
                  stroke={theme.barFill}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Circle
                  cx={paceChart.lastX}
                  cy={paceChart.lastY}
                  r={4}
                  fill={theme.barFill}
                />
              </>
            )}
          </Svg>
        </View>

        <View style={styles.paceAxisRow}>
          <Text style={[TYPE.caption2, TABULAR, { color: theme.label3 }]}>Day 1</Text>
          {budget > 0 && <Text style={[TYPE.caption2, { color: theme.label3 }]}>--- Ideal pace</Text>}
          <Text style={[TYPE.caption2, TABULAR, { color: theme.label3 }]}>Day {totalDays}</Text>
        </View>

        <Text style={[TYPE.footnote, styles.paceSummary, { color: theme.label2 }]}>
          {isFutureMonth
            ? 'Spending pace will appear once this month begins.'
            : budget <= 0
              ? 'Set a monthly spending cap in Plan to track your pace against a target.'
              : metrics.projectedDelta >= 0
                ? `At this pace, you'll finish ${formatMoney(metrics.projectedDelta, currency)} under your monthly cap.`
                : `At this pace, you're tracking ${formatMoney(Math.abs(metrics.projectedDelta), currency)} over your monthly cap.`}
        </Text>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* 3. Monthly Spend Heatmap */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>Spend Heatmap</Text>
          <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
            {activeHeatDay
              ? `Day ${activeHeatDay} · ${formatMoney(activeHeatAmount, currency)}`
              : 'Tap any day'}
          </Text>
        </View>

        <View style={styles.weekHeaderRow}>
          {WEEKDAYS.map((w, i) => (
            <Text key={`${w}_${i}`} style={[TYPE.caption2, styles.weekLabel, { color: theme.label3 }]}>
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.heatGrid}>
          {heatmap.map((cell) => {
            if (cell.empty) {
              return <View key={cell.key} style={styles.heatCellSlot} />;
            }
            const isSelected = activeHeatDay === cell.day;
            const bg = getHeatColor(cell.level, cell.isFuture);
            return (
              <Pressable
                key={cell.key}
                disabled={cell.isFuture}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                  setSelectedHeatDay(cell.day);
                }}
                style={styles.heatCellSlot}
                accessibilityRole="button"
                accessibilityLabel={`Day ${cell.day}, spent ${formatMoney(cell.amount, currency)}`}
              >
                <View
                  style={[
                    styles.heatSquare,
                    {
                      backgroundColor: bg,
                      borderColor: isSelected
                        ? theme.label
                        : cell.isFuture
                          ? theme.separator
                          : 'transparent',
                      borderWidth: isSelected ? 1.75 : cell.isFuture ? StyleSheet.hairlineWidth : 0,
                    },
                  ]}
                >
                  <Text
                    style={[
                      TYPE.caption2,
                      TABULAR,
                      {
                        color:
                          cell.level >= 2 && !cell.isFuture
                            ? theme.accentOnFill
                            : cell.isFuture
                              ? theme.label3
                              : theme.label2,
                        fontWeight: isSelected || cell.isToday ? '700' : '500',
                      },
                    ]}
                  >
                    {cell.day}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Legend */}
        <View style={styles.legendRow}>
          <Text style={[TYPE.caption2, { color: theme.label3 }]}>Less</Text>
          {[0, 1, 2, 3].map((lvl) => (
            <View
              key={lvl}
              style={[
                styles.legendDot,
                { backgroundColor: getHeatColor(lvl as 0 | 1 | 2 | 3, false) },
              ]}
            />
          ))}
          <Text style={[TYPE.caption2, { color: theme.label3 }]}>More</Text>
        </View>

        {/* Tapped day's entries */}
        {activeHeatDay !== null && activeHeatTxs.length > 0 && (
          <View style={[styles.heatDayDetail, { borderTopColor: theme.separator }]}>
            {activeHeatTxs.map((tx, idx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                currency={currency}
                showDivider={idx > 0}
                onPress={onSelectTransaction}
              />
            ))}
          </View>
        )}
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* 4. 6-Month Spending Trend */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>6-Month Trend</Text>
          <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
            {activeTrend.short} · {formatMoney(activeTrend.spent, currency)}
            {activeTrend.savedPct !== null ? ` · ${activeTrend.savedPct}% saved` : ''}
          </Text>
        </View>

        <View style={styles.trendBars}>
          {sixMonths.map((m, idx) => {
            const h = m.spent === 0 ? 4 : Math.max(10, Math.round((m.spent / maxSixMonth) * 72));
            const active = idx === selectedTrendIdx;
            return (
              <Pressable
                key={m.key}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                  setSelectedTrendIdx(idx);
                }}
                style={styles.trendCol}
                accessibilityRole="button"
                accessibilityLabel={`${m.short}: ${formatMoney(m.spent, currency)}`}
              >
                <View style={styles.trendBarWrap}>
                  <View
                    style={[
                      styles.trendBar,
                      {
                        height: h,
                        backgroundColor: active ? theme.barFill : theme.fill,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    TYPE.caption2,
                    { color: active ? theme.label : theme.label3, fontWeight: active ? '700' : '500' },
                  ]}
                >
                  {m.short}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* 5. Category Comparison vs Last Month */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>
            Vs. Previous Month
          </Text>
        </View>

        {categoryDeltas.length === 0 ? (
          <Text style={[TYPE.subhead, styles.emptyText, { color: theme.label2 }]}>
            Log expenses to see month-over-month shifts.
          </Text>
        ) : (
          categoryDeltas.map((item, idx) => (
            <View key={item.cat}>
              {idx > 0 && <View style={[styles.innerDivider, { backgroundColor: theme.separator }]} />}
              <View style={styles.deltaRow}>
                <View style={styles.deltaLeft}>
                  <CategoryIcon category={item.cat} color={theme.label2} size={16} />
                  <Text style={[TYPE.subhead, { color: theme.label }]}>{item.cat}</Text>
                </View>
                <View style={styles.deltaRight}>
                  <Text
                    style={[
                      TYPE.footnote,
                      TABULAR,
                      { color: item.isUp ? theme.dangerText : theme.label2 },
                    ]}
                  >
                    {item.deltaLabel}
                  </Text>
                  <Text style={[TYPE.subhead, TABULAR, { color: theme.label, fontWeight: '600' }]}>
                    {formatMoney(item.curr, currency)}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* 6. Largest Expenses This Month */}
      <View style={styles.section}>
        <View style={[styles.sectionHeader, { marginBottom: 4 }]}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>
            Largest Expenses
          </Text>
        </View>

        {largestExpenses.length === 0 ? (
          <Text style={[TYPE.subhead, styles.emptyText, { color: theme.label2 }]}>
            No expenses logged this month.
          </Text>
        ) : (
          largestExpenses.map((tx, idx) => (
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
  pulseSection: {
    paddingTop: 6,
    paddingBottom: 16,
  },
  pulseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  pulseCell: {
    flex: 1,
    gap: 3,
  },
  pulseRight: {
    paddingLeft: 18,
  },
  pulseVal: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  vDivider: {
    width: StyleSheet.hairlineWidth,
    height: 36,
  },
  hDivider: {
    height: StyleSheet.hairlineWidth,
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
    marginBottom: 14,
  },
  svgBox: {
    width: '100%',
    height: 132,
  },
  paceAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  paceSummary: {
    marginTop: 12,
    lineHeight: 19,
  },
  weekHeaderRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
  },
  heatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  heatCellSlot: {
    width: '14.285%',
    padding: 3,
  },
  heatSquare: {
    aspectRatio: 1,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 10,
  },
  legendDot: {
    width: 11,
    height: 11,
    borderRadius: 3,
  },
  heatDayDetail: {
    marginTop: 14,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  trendBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 98,
  },
  trendCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
    gap: 7,
  },
  trendBarWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  trendBar: {
    width: 26,
    borderRadius: 5,
  },
  innerDivider: {
    height: StyleSheet.hairlineWidth,
  },
  deltaRow: {
    minHeight: 48,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  deltaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  deltaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 0,
  },
  emptyText: {
    paddingVertical: 16,
    fontWeight: '400',
  },
});
