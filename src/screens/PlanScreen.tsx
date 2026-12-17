import React, { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight } from 'lucide-react-native';
import { CategoryIcon } from '../components/CategoryIcon';
import { BillFormSheet, EditBudgetSheet } from '../components/PlanSheets';
import { useFinance } from '../store/FinanceContext';
import { RADIUS, TABULAR, TYPE, useTheme } from '../theme/tokens';
import { EXPENSE_CATEGORIES, RecurringBill } from '../types/finance';
import { formatMoney } from '../utils/format';

interface PlanScreenProps {
  onToast: (message: string) => void;
}

type BudgetEditTarget =
  | { kind: 'monthly'; amount: number }
  | { kind: 'category'; name: string; amount: number };

export function PlanScreen({ onToast }: PlanScreenProps) {
  const theme = useTheme();
  const {
    snapshot,
    selectedMonth,
    monthTransactions,
    updateMonthlyBudget,
    updateCategoryLimit,
    addBill,
    updateBill,
    deleteBill,
    toggleBillPaid,
  } = useFinance();

  const [editTarget, setEditTarget] = useState<BudgetEditTarget | null>(null);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);

  const currency = snapshot.settings.currency;
  const budget = snapshot.settings.monthlyBudget;

  const { income, spent, left, pct, spentByCategory } = useMemo(() => {
    const inc = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const exp = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const byCat: Record<string, number> = {};
    for (const t of monthTransactions) {
      if (t.type === 'expense') byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    }
    return {
      income: inc,
      spent: exp,
      left: budget - exp,
      pct: budget > 0 ? Math.min(100, Math.round((exp / budget) * 100)) : 0,
      spentByCategory: byCat,
    };
  }, [monthTransactions, budget]);

  const savedPct = income > 0 ? Math.max(0, Math.round(((income - spent) / income) * 100)) : null;

  const handleToggleBill = async (billId: string) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const res = await toggleBillPaid(billId);
    if (res.billName) {
      onToast(res.paid ? `${res.billName} logged as paid` : `${res.billName} marked unpaid`);
    }
  };

  const openNewBill = () => {
    setEditingBill(null);
    setBillModalOpen(true);
  };

  const openEditBill = (bill: RecurringBill) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    setEditingBill(bill);
    setBillModalOpen(true);
  };

  return (
    <View>
      {/* Monthly Spending Cap */}
      <View style={styles.heroSection}>
        <View style={styles.rowBetween}>
          <Text style={[TYPE.footnote, { color: theme.label2 }]}>Monthly spending cap</Text>
          <Pressable
            onPress={() => setEditTarget({ kind: 'monthly', amount: budget })}
            hitSlop={10}
          >
            <Text style={[TYPE.footnote, { color: theme.label, fontWeight: '600' }]}>
              {budget > 0 ? 'Edit' : 'Set'}
            </Text>
          </Pressable>
        </View>

        <Text
          style={[
            TYPE.heroAmount,
            TABULAR,
            styles.capAmount,
            { color: budget > 0 ? theme.label : theme.label3, fontSize: 34 },
          ]}
        >
          {budget > 0 ? formatMoney(budget, currency) : 'Not set'}
        </Text>

        {budget > 0 ? (
          <>
            <View style={[styles.track, { backgroundColor: theme.barTrack }]}>
              <View style={[styles.trackFill, { backgroundColor: theme.barFill, width: `${pct}%` }]} />
            </View>

            <View style={styles.subRow}>
              <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
                {formatMoney(spent, currency)} spent · {formatMoney(left, currency)} left
              </Text>
              {savedPct !== null && (
                <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>Saved {savedPct}%</Text>
              )}
            </View>
          </>
        ) : (
          <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
            {formatMoney(spent, currency)} spent this month · Tap Set to add a monthly cap
          </Text>
        )}
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* Category Limits */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>Category Limits</Text>
          <Text style={[TYPE.footnote, { color: theme.label3 }]}>Tap to edit</Text>
        </View>

        {EXPENSE_CATEGORIES.map((cat, idx) => {
          const limit = snapshot.categoryLimits[cat] || 0;
          const used = spentByCategory[cat] || 0;
          const over = limit > 0 && used > limit;
          const barPct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
          return (
            <Pressable
              key={cat}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                setEditTarget({ kind: 'category', name: cat, amount: limit });
              }}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${cat} limit`}
              style={({ pressed }) => [
                styles.catItem,
                idx > 0 && { marginTop: 6 },
                { opacity: pressed ? 0.55 : 1 },
              ]}
            >
              <View style={styles.catTop}>
                <View style={styles.catLeft}>
                  <CategoryIcon category={cat} color={theme.label2} size={16} />
                  <Text style={[TYPE.subhead, { color: theme.label }]} numberOfLines={1}>
                    {cat}
                  </Text>
                  {over && (
                    <Text style={[TYPE.caption2, { color: theme.dangerText }]}>Over</Text>
                  )}
                </View>
                <View style={styles.catRightGroup}>
                  <Text style={[TYPE.footnote, TABULAR, { color: theme.label, fontWeight: '600' }]}>
                    {formatMoney(used, currency)}
                  </Text>
                  <Text style={[TYPE.footnote, TABULAR, { color: theme.label3 }]}>
                    {limit > 0 ? `/ ${formatMoney(limit, currency)}` : '· No limit'}
                  </Text>
                  <ChevronRight size={14} color={theme.label3} strokeWidth={2} />
                </View>
              </View>
              {limit > 0 && (
                <View style={[styles.trackThin, { backgroundColor: theme.barTrack }]}>
                  <View style={[styles.trackFill, { backgroundColor: theme.barFill, width: `${barPct}%` }]} />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* Recurring Bills */}
      <View style={styles.section}>
        <View style={[styles.sectionHeader, { marginBottom: 6 }]}>
          <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>Recurring Bills</Text>
          <Pressable onPress={openNewBill} hitSlop={10}>
            <Text style={[TYPE.footnote, { color: theme.label, fontWeight: '600' }]}>Add Bill</Text>
          </Pressable>
        </View>

        {snapshot.bills.length === 0 ? (
          <Text style={[TYPE.subhead, styles.emptyText, { color: theme.label2 }]}>
            No recurring bills added yet.
          </Text>
        ) : (
          snapshot.bills.map((bill, idx) => {
            const paid = bill.paidMonths.includes(selectedMonth.key);
            return (
              <View key={bill.id}>
                {idx > 0 && <View style={[styles.innerDivider, { backgroundColor: theme.separator }]} />}
                <View style={styles.billRow}>
                  <Pressable
                    onPress={() => openEditBill(bill)}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${bill.name}`}
                    style={({ pressed }) => [styles.billTapArea, { opacity: pressed ? 0.55 : 1 }]}
                  >
                    <View style={styles.iconWrap}>
                      <CategoryIcon category="Bills" color={theme.label2} size={18} />
                    </View>
                    <View style={styles.billMain}>
                      <Text style={[TYPE.subhead, { color: theme.label }]} numberOfLines={1}>
                        {bill.name}
                      </Text>
                      <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
                        Due day {bill.dueDay} · {formatMoney(bill.amount, currency)}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={() => handleToggleBill(bill.id)}
                    hitSlop={6}
                    style={[
                      styles.payBtn,
                      {
                        backgroundColor: paid ? theme.fill2 : theme.accentFill,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        TYPE.footnote,
                        {
                          color: paid ? theme.label : theme.accentOnFill,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {paid ? 'Paid ✓' : 'Mark Paid'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Single Budget / Category Limit Modal (avoids Android multi-modal focus conflicts) */}
      <EditBudgetSheet
        visible={Boolean(editTarget)}
        title={
          editTarget?.kind === 'category'
            ? `${editTarget.name} Limit`
            : 'Monthly Budget'
        }
        subtitle={
          editTarget?.kind === 'category'
            ? 'Set a monthly spending ceiling for this category.'
            : 'Set your calm spending target for the month.'
        }
        initialAmount={editTarget?.amount ?? budget}
        onClose={() => setEditTarget(null)}
        onSave={async (val) => {
          if (!editTarget) return;
          if (editTarget.kind === 'category') {
            await updateCategoryLimit(editTarget.name, val);
            onToast(val > 0 ? `${editTarget.name} limit updated` : `${editTarget.name} limit cleared`);
          } else {
            await updateMonthlyBudget(val);
            onToast(val > 0 ? 'Monthly budget updated' : 'Monthly budget cleared');
          }
        }}
      />

      <BillFormSheet
        visible={billModalOpen}
        initialBill={editingBill}
        onClose={() => {
          setBillModalOpen(false);
          setEditingBill(null);
        }}
        onSave={async (bill) => {
          if (bill.id) {
            await updateBill({ id: bill.id, name: bill.name, amount: bill.amount, dueDay: bill.dueDay });
            onToast('Recurring bill updated');
          } else {
            await addBill({ name: bill.name, amount: bill.amount, dueDay: bill.dueDay });
            onToast('Recurring bill added');
          }
        }}
        onDelete={async (billId) => {
          await deleteBill(billId);
          onToast('Recurring bill removed');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heroSection: {
    paddingTop: 6,
    paddingBottom: 22,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  capAmount: {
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
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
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
  catItem: {
    paddingVertical: 8,
    gap: 8,
  },
  catTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  catLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  innerDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 34,
  },
  billRow: {
    minHeight: 58,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  billTapArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconWrap: {
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  billMain: {
    flex: 1,
    gap: 2,
  },
  payBtn: {
    minHeight: 34,
    paddingHorizontal: 13,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  emptyText: {
    paddingVertical: 20,
    fontWeight: '400',
  },
});
