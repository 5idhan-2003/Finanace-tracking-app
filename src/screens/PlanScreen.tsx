import React, { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { CategoryIcon } from '../components/CategoryIcon';
import { AddBillSheet, EditBudgetSheet } from '../components/PlanSheets';
import { useFinance } from '../store/FinanceContext';
import { RADIUS, SPACE, TABULAR, TYPE, useTheme } from '../theme/tokens';
import { formatMoney } from '../utils/format';

interface PlanScreenProps {
  onToast: (message: string) => void;
}

export function PlanScreen({ onToast }: PlanScreenProps) {
  const theme = useTheme();
  const {
    snapshot,
    selectedMonth,
    monthTransactions,
    updateMonthlyBudget,
    updateCategoryLimit,
    addBill,
    deleteBill,
    toggleBillPaid,
  } = useFinance();

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<{ name: string; limit: number } | null>(null);
  const [billModalOpen, setBillModalOpen] = useState(false);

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

  const confirmDeleteBill = (billId: string, name: string) => {
    Alert.alert('Remove Bill', `Remove "${name}" from recurring bills?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteBill(billId);
          onToast('Recurring bill removed');
        },
      },
    ]);
  };

  return (
    <View>
      {/* Monthly Spending Cap */}
      <View style={[styles.card, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
        <View style={styles.cardTopRow}>
          <Text style={[TYPE.caption1, { color: theme.label2, letterSpacing: 0.5 }]}>
            MONTHLY SPENDING CAP
          </Text>
          <Pressable
            onPress={() => setBudgetModalOpen(true)}
            hitSlop={8}
            style={[styles.smallBtn, { backgroundColor: theme.fill2 }]}
          >
            <Text style={[TYPE.footnote, { color: theme.label, fontWeight: '600' }]}>Edit</Text>
          </Pressable>
        </View>

        <Text style={[TYPE.title1, TABULAR, { color: theme.label, fontSize: 30, marginTop: 4 }]}>
          {formatMoney(budget, currency)}
        </Text>

        <View style={styles.subRow}>
          <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
            {formatMoney(spent, currency)} spent · {formatMoney(left, currency)} left
          </Text>
          {savedPct !== null && (
            <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>Saved {savedPct}%</Text>
          )}
        </View>

        <View style={[styles.track, { backgroundColor: theme.barTrack }]}>
          <View style={[styles.trackFill, { backgroundColor: theme.barFill, width: `${pct}%` }]} />
        </View>
      </View>

      {/* Category Limits */}
      <View style={styles.sectionHeader}>
        <Text style={[TYPE.footnote, styles.sectionTitle, { color: theme.label2 }]}>CATEGORY LIMITS</Text>
        <Text style={[TYPE.caption1, { color: theme.label3, fontWeight: '400', letterSpacing: 0 }]}>
          Tap to edit
        </Text>
      </View>

      <View style={[styles.listCard, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
        {Object.entries(snapshot.categoryLimits).map(([cat, limit], idx) => {
          const used = spentByCategory[cat] || 0;
          const over = used > limit;
          const barPct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
          return (
            <View key={cat}>
              {idx > 0 && <View style={[styles.innerDivider, { backgroundColor: theme.separator }]} />}
              <Pressable
                onPress={() => setEditingCat({ name: cat, limit })}
                style={({ pressed }) => [
                  styles.catItem,
                  { backgroundColor: pressed ? theme.fill2 : 'transparent' },
                ]}
              >
                <View style={styles.catTop}>
                  <View style={styles.catLeft}>
                    <CategoryIcon category={cat} color={theme.label} size={16} />
                    <Text style={[TYPE.subhead, { color: theme.label }]}>{cat}</Text>
                  </View>
                  <View style={styles.catRight}>
                    {over && (
                      <View style={[styles.overBadge, { backgroundColor: theme.dangerBg }]}>
                        <Text style={[TYPE.caption2, { color: theme.dangerText }]}>Over</Text>
                      </View>
                    )}
                    <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
                      {formatMoney(used, currency)} / {formatMoney(limit, currency)}
                    </Text>
                  </View>
                </View>
                <View style={[styles.trackThin, { backgroundColor: theme.barTrack }]}>
                  <View style={[styles.trackFill, { backgroundColor: theme.barFill, width: `${barPct}%` }]} />
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>

      {/* Recurring Bills */}
      <View style={styles.sectionHeader}>
        <Text style={[TYPE.footnote, styles.sectionTitle, { color: theme.label2 }]}>RECURRING BILLS</Text>
        <Pressable onPress={() => setBillModalOpen(true)} hitSlop={10}>
          <Text style={[TYPE.footnote, { color: theme.label, fontWeight: '500' }]}>Add Bill</Text>
        </Pressable>
      </View>

      <View style={[styles.listCard, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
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
                <Pressable
                  onLongPress={() => confirmDeleteBill(bill.id, bill.name)}
                  style={styles.billRow}
                >
                  <View style={[styles.iconBox, { backgroundColor: theme.fill2 }]}>
                    <CategoryIcon category="Bills" color={theme.label} size={17} />
                  </View>
                  <View style={styles.billMain}>
                    <Text style={[TYPE.subhead, { color: theme.label }]} numberOfLines={1}>
                      {bill.name}
                    </Text>
                    <Text style={[TYPE.footnote, TABULAR, { color: theme.label2 }]}>
                      Due day {bill.dueDay} · {formatMoney(bill.amount, currency)}
                    </Text>
                  </View>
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
                </Pressable>
              </View>
            );
          })
        )}
      </View>

      {/* Modals */}
      <EditBudgetSheet
        visible={budgetModalOpen}
        title="Monthly Budget"
        subtitle="Set your calm spending target for the month."
        initialAmount={budget}
        onClose={() => setBudgetModalOpen(false)}
        onSave={async (val) => {
          await updateMonthlyBudget(val);
          onToast('Monthly budget updated');
        }}
      />

      <EditBudgetSheet
        visible={Boolean(editingCat)}
        title={editingCat ? `${editingCat.name} Limit` : 'Category Limit'}
        subtitle="Set a monthly ceiling for this category."
        initialAmount={editingCat?.limit ?? 5000}
        onClose={() => setEditingCat(null)}
        onSave={async (val) => {
          if (!editingCat) return;
          await updateCategoryLimit(editingCat.name, val);
          onToast(`${editingCat.name} limit updated`);
        }}
      />

      <AddBillSheet
        visible={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        onSave={async (bill) => {
          await addBill(bill);
          onToast('Recurring bill added');
        }}
      />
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
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  smallBtn: {
    minHeight: 32,
    paddingHorizontal: 13,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 12,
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
  catRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  overBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  billRow: {
    minHeight: 60,
    paddingHorizontal: SPACE[4],
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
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
  },
  emptyText: {
    paddingVertical: 32,
    textAlign: 'center',
    fontWeight: '400',
  },
});
