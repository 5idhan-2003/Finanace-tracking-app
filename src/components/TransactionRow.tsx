import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CurrencyCode, Transaction } from '../types/finance';
import { TABULAR, TYPE, useTheme } from '../theme/tokens';
import { formatHumanDate, formatMoney } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface TransactionRowProps {
  transaction: Transaction;
  currency: CurrencyCode;
  showDivider?: boolean;
  onPress: (tx: Transaction) => void;
}

/**
 * Cardless Paper & Ink ledger row — pure canvas with crisp hairline divider.
 */
export function TransactionRow({ transaction, currency, showDivider, onPress }: TransactionRowProps) {
  const theme = useTheme();
  const signedAmount =
    transaction.type === 'income'
      ? formatMoney(transaction.amount, currency, { signed: true })
      : formatMoney(-transaction.amount, currency);

  return (
    <View>
      {showDivider && (
        <View style={[styles.divider, { backgroundColor: theme.separator }]} />
      )}
      <Pressable
        onPress={() => onPress(transaction)}
        accessibilityRole="button"
        accessibilityLabel={`${transaction.note || transaction.category}, ${signedAmount}`}
        style={({ pressed }) => [
          styles.row,
          { opacity: pressed ? 0.55 : 1 },
        ]}
      >
        <View style={styles.iconWrap}>
          <CategoryIcon category={transaction.category} color={theme.label2} size={18} />
        </View>
        <View style={styles.main}>
          <Text style={[TYPE.subhead, { color: theme.label }]} numberOfLines={1}>
            {transaction.note || transaction.category}
          </Text>
          <Text style={[TYPE.footnote, { color: theme.label2 }]} numberOfLines={1}>
            {transaction.category} · {formatHumanDate(transaction.date)}
          </Text>
        </View>
        <Text style={[TYPE.subhead, TABULAR, styles.amount, { color: theme.label }]} numberOfLines={1}>
          {signedAmount}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 34,
  },
  row: {
    minHeight: 56,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconWrap: {
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: {
    flex: 1,
    gap: 2,
  },
  amount: {
    fontWeight: '600',
    letterSpacing: -0.2,
    flexShrink: 0,
  },
});
