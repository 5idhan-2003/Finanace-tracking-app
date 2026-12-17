import React from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RADIUS, SPACE, TABULAR, TYPE, useTheme } from '../theme/tokens';
import { CurrencyCode, Transaction } from '../types/finance';
import { formatMoney } from '../utils/format';

interface Props {
  transaction: Transaction | null;
  currency: CurrencyCode;
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
}

export function TransactionDetailSheet({ transaction, currency, onClose, onDelete }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  if (!transaction) return null;

  const signed =
    transaction.type === 'income'
      ? formatMoney(transaction.amount, currency, { signed: true })
      : formatMoney(-transaction.amount, currency);

  const handleDelete = async () => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    await onDelete(transaction.id);
    onClose();
  };

  return (
    <Modal
      visible={Boolean(transaction)}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.bgCell,
              borderTopColor: theme.separatorStrong,
              paddingBottom: Math.max(insets.bottom, 24) + 12,
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: theme.separatorStrong }]} />

          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={8} style={styles.sideBtn}>
              <Text style={[TYPE.subhead, { color: theme.label2 }]}>Close</Text>
            </Pressable>
            <Text style={[TYPE.headline, { color: theme.label }]}>Details</Text>
            <View style={styles.sideBtn} />
          </View>

          <View style={styles.hero}>
            <Text style={[TYPE.title1, TABULAR, { color: theme.label, fontSize: 32 }]}>{signed}</Text>
            <Text style={[TYPE.footnote, { color: theme.label2, marginTop: 4 }]}>
              {transaction.type === 'income' ? 'Income' : 'Expense'}
            </Text>
          </View>

          <View style={styles.kvList}>
            <View style={[styles.kvRow, { borderBottomColor: theme.separator }]}>
              <Text style={[TYPE.subhead, { color: theme.label2, fontWeight: '400' }]}>Category</Text>
              <Text style={[TYPE.subhead, { color: theme.label }]}>{transaction.category}</Text>
            </View>
            <View style={[styles.kvRow, { borderBottomColor: theme.separator }]}>
              <Text style={[TYPE.subhead, { color: theme.label2, fontWeight: '400' }]}>Note</Text>
              <Text style={[TYPE.subhead, { color: theme.label }]}>{transaction.note || '—'}</Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={[TYPE.subhead, { color: theme.label2, fontWeight: '400' }]}>Date</Text>
              <Text style={[TYPE.subhead, TABULAR, { color: theme.label }]}>{transaction.date}</Text>
            </View>
          </View>

          <Pressable
            onPress={handleDelete}
            accessibilityRole="button"
            accessibilityLabel="Delete Entry"
            style={({ pressed }) => [
              styles.deleteBtn,
              { backgroundColor: theme.dangerBg, opacity: pressed ? 0.75 : 1 },
            ]}
          >
            <Text style={[TYPE.subhead, { color: theme.dangerText, fontWeight: '600' }]}>
              Delete Entry
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  sheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    paddingHorizontal: SPACE[5],
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: RADIUS.pill,
    alignSelf: 'center',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideBtn: {
    minHeight: 44,
    minWidth: 54,
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  kvList: {
    marginBottom: 20,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  deleteBtn: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
