import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Delete } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RADIUS, SPACE, TABULAR, TYPE, useTheme } from '../theme/tokens';
import {
  CategoryName,
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  TransactionType,
} from '../types/finance';
import { CategoryIcon } from './CategoryIcon';

interface QuickAddSheetProps {
  visible: boolean;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (entry: {
    type: TransactionType;
    amount: number;
    category: CategoryName;
    note: string;
  }) => Promise<void>;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'] as const;

/**
 * 3-Second Quick-Add Bottom Sheet with built-in tactile numeric keypad.
 * Follows Apple HIG sheets.md › Mobile (grabber, leading Cancel, trailing Save).
 */
export function QuickAddSheet({ visible, currency, onClose, onSave }: QuickAddSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<CategoryName>('Food');
  const [rawAmount, setRawAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setType('expense');
      setCategory('Food');
      setRawAmount('');
      setNote('');
      setSaving(false);
    }
  }, [visible]);

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const handleTypeChange = (next: TransactionType) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    setType(next);
    setCategory(next === 'expense' ? 'Food' : 'Salary');
  };

  const handleKeyPress = (key: (typeof KEYS)[number]) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setRawAmount((prev) => {
      if (key === 'back') return prev.slice(0, -1);
      if (key === '.') {
        if (prev.includes('.')) return prev;
        return (prev || '0') + '.';
      }
      if (prev.includes('.') && prev.split('.')[1].length >= 2) return prev;
      if (prev.length >= 9) return prev;
      return prev === '0' ? key : prev + key;
    });
  };

  const handleSave = async () => {
    const amount = parseFloat(rawAmount);
    if (!amount || amount <= 0 || saving) return;
    setSaving(true);
    try {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await onSave({ type, amount, category, note });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const symbol = (CURRENCIES[currency] ?? CURRENCIES.INR).symbol;
  const amountValid = parseFloat(rawAmount) > 0;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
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

          {/* Header: Leading Cancel, Title, Trailing Prominent Save */}
          <View style={styles.header}>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={styles.headerSideBtn}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
            >
              <Text style={[TYPE.subhead, { color: theme.label2 }]}>Cancel</Text>
            </Pressable>

            <Text style={[TYPE.headline, { color: theme.label }]}>New Entry</Text>

            <Pressable
              onPress={handleSave}
              disabled={!amountValid || saving}
              accessibilityRole="button"
              accessibilityLabel="Save Entry"
              style={({ pressed }) => [
                styles.saveBtn,
                {
                  backgroundColor: theme.accentFill,
                  opacity: !amountValid ? 0.35 : pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[styles.saveBtnText, { color: theme.accentOnFill }]}>Save</Text>
            </Pressable>
          </View>

          {/* Segmented Expense / Income */}
          <View style={[styles.segmented, { backgroundColor: theme.segmentTrack }]}>
            {(['expense', 'income'] as const).map((t) => {
              const active = t === type;
              return (
                <Pressable
                  key={t}
                  onPress={() => handleTypeChange(t)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.segmentBtn,
                    active && { backgroundColor: theme.segmentSelected },
                  ]}
                >
                  <Text
                    style={[
                      TYPE.footnote,
                      {
                        color: active ? theme.label : theme.label2,
                        fontWeight: active ? '600' : '500',
                      },
                    ]}
                  >
                    {t === 'expense' ? 'Expense' : 'Income'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Large Centered Tabular Amount Readout */}
          <View style={styles.amountStage}>
            <Text
              style={[
                styles.amountReadout,
                TABULAR,
                { color: rawAmount ? theme.label : theme.label3 },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {symbol}
              {rawAmount || '0'}
            </Text>
          </View>

          {/* Category Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
            keyboardShouldPersistTaps="handled"
          >
            {categories.map((cat) => {
              const active = cat === category;
              return (
                <Pressable
                  key={cat}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                    setCategory(cat);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.accentFill : theme.bgCell,
                      borderColor: active ? 'transparent' : theme.separatorStrong,
                    },
                  ]}
                >
                  <CategoryIcon
                    category={cat}
                    color={active ? theme.accentOnFill : theme.label}
                    size={15}
                  />
                  <Text
                    style={[
                      TYPE.footnote,
                      {
                        color: active ? theme.accentOnFill : theme.label,
                        fontWeight: '500',
                      },
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Optional Short Note */}
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a short note (optional)"
            placeholderTextColor={theme.placeholder}
            maxLength={48}
            returnKeyType="done"
            style={[
              styles.noteInput,
              {
                backgroundColor: theme.fill2,
                color: theme.label,
              },
            ]}
          />

          {/* Tactile Custom Numeric Keypad */}
          <View style={styles.keypad}>
            {KEYS.map((k) => {
              const isGhost = k === '.' || k === 'back';
              return (
                <Pressable
                  key={k}
                  onPress={() => handleKeyPress(k)}
                  accessibilityRole="button"
                  accessibilityLabel={k === 'back' ? 'Delete digit' : k}
                  style={({ pressed }) => [
                    styles.key,
                    {
                      backgroundColor: pressed
                        ? theme.fill
                        : isGhost
                          ? 'transparent'
                          : theme.fill2,
                    },
                  ]}
                >
                  {k === 'back' ? (
                    <Delete size={21} color={theme.label} strokeWidth={1.85} />
                  ) : (
                    <Text style={[styles.keyText, TABULAR, { color: theme.label }]}>{k}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </KeyboardAvoidingView>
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
    paddingHorizontal: 18,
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
    marginBottom: 12,
  },
  headerSideBtn: {
    minHeight: 44,
    minWidth: 56,
    justifyContent: 'center',
  },
  saveBtn: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 11,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountStage: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  amountReadout: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: '700',
    letterSpacing: -1.4,
  },
  chipsRow: {
    gap: 7,
    paddingBottom: 12,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteInput: {
    minHeight: 44,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    fontSize: 15,
    marginBottom: 12,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  key: {
    width: '31.4%',
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 21,
    fontWeight: '500',
  },
});
