import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RADIUS, SPACE, TABULAR, TYPE, useTheme } from '../theme/tokens';
import { RecurringBill } from '../types/finance';

interface BudgetSheetProps {
  visible: boolean;
  title: string;
  subtitle: string;
  initialAmount: number;
  onClose: () => void;
  onSave: (amount: number) => Promise<void>;
}

export function EditBudgetSheet({
  visible,
  title,
  subtitle,
  initialAmount,
  onClose,
  onSave,
}: BudgetSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [raw, setRaw] = useState('');
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (visible) {
      setRaw(String(initialAmount || ''));
      const t = setTimeout(() => inputRef.current?.focus(), 180);
      return () => clearTimeout(t);
    }
  }, [visible, initialAmount]);

  const valid = parseFloat(raw) > 0;

  const handleSave = async () => {
    const num = parseFloat(raw);
    if (!num || num <= 0) return;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await onSave(num);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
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
              <Text style={[TYPE.subhead, { color: theme.label2 }]}>Cancel</Text>
            </Pressable>
            <Text style={[TYPE.headline, { color: theme.label }]}>{title}</Text>
            <Pressable
              onPress={handleSave}
              disabled={!valid}
              style={[styles.saveBtn, { backgroundColor: theme.accentFill, opacity: valid ? 1 : 0.35 }]}
            >
              <Text style={[styles.saveText, { color: theme.accentOnFill }]}>Save</Text>
            </Pressable>
          </View>
          <Text style={[TYPE.footnote, { color: theme.label2, marginBottom: 12 }]}>{subtitle}</Text>
          <TextInput
            ref={inputRef}
            value={raw}
            onChangeText={setRaw}
            keyboardType="decimal-pad"
            placeholder="60000"
            placeholderTextColor={theme.placeholder}
            style={[styles.input, TABULAR, { backgroundColor: theme.fill2, color: theme.label }]}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface BillFormSheetProps {
  visible: boolean;
  initialBill: RecurringBill | null; // null = create new, non-null = edit existing
  onClose: () => void;
  onSave: (bill: { id?: string; name: string; amount: number; dueDay: number }) => Promise<void>;
  onDelete?: (billId: string) => Promise<void>;
}

/**
 * Paper & Ink bottom sheet for both adding and editing/removing a recurring bill.
 */
export function BillFormSheet({ visible, initialBill, onClose, onSave, onDelete }: BillFormSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('');
  const nameRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const isEditing = Boolean(initialBill);

  useEffect(() => {
    if (visible) {
      setName(initialBill?.name ?? '');
      setAmount(initialBill ? String(initialBill.amount) : '');
      setDueDay(initialBill ? String(initialBill.dueDay) : '');
      if (!initialBill) {
        const t = setTimeout(() => nameRef.current?.focus(), 180);
        return () => clearTimeout(t);
      }
    }
  }, [visible, initialBill]);

  const valid = name.trim().length > 0 && parseFloat(amount) > 0;

  const handleSave = async () => {
    const num = parseFloat(amount);
    if (!name.trim() || !num || num <= 0) return;
    const day = Math.min(28, Math.max(1, parseInt(dueDay, 10) || 1));
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await onSave({ id: initialBill?.id, name: name.trim(), amount: num, dueDay: day });
    onClose();
  };

  const handleDelete = async () => {
    if (!initialBill || !onDelete) return;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    await onDelete(initialBill.id);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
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
              <Text style={[TYPE.subhead, { color: theme.label2 }]}>Cancel</Text>
            </Pressable>
            <Text style={[TYPE.headline, { color: theme.label }]}>
              {isEditing ? 'Edit Bill' : 'New Recurring Bill'}
            </Text>
            <Pressable
              onPress={handleSave}
              disabled={!valid}
              style={[styles.saveBtn, { backgroundColor: theme.accentFill, opacity: valid ? 1 : 0.35 }]}
            >
              <Text style={[styles.saveText, { color: theme.accentOnFill }]}>
                {isEditing ? 'Save' : 'Add'}
              </Text>
            </Pressable>
          </View>

          <View style={{ gap: 12 }}>
            <View style={styles.fieldGroup}>
              <Text style={[TYPE.caption1, { color: theme.label2, letterSpacing: 0 }]}>Name</Text>
              <TextInput
                ref={nameRef}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Broadband, Gym"
                placeholderTextColor={theme.placeholder}
                maxLength={32}
                style={[styles.input, { backgroundColor: theme.fill2, color: theme.label }]}
              />
            </View>

            <View style={styles.twoFields}>
              <View style={[styles.fieldGroup, { flex: 1.4 }]}>
                <Text style={[TYPE.caption1, { color: theme.label2, letterSpacing: 0 }]}>Amount</Text>
                <TextInput
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={theme.placeholder}
                  style={[styles.input, TABULAR, { backgroundColor: theme.fill2, color: theme.label }]}
                />
              </View>

              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={[TYPE.caption1, { color: theme.label2, letterSpacing: 0 }]}>Due day (1–28)</Text>
                <TextInput
                  value={dueDay}
                  onChangeText={setDueDay}
                  keyboardType="number-pad"
                  placeholder="1"
                  placeholderTextColor={theme.placeholder}
                  maxLength={2}
                  style={[styles.input, TABULAR, { backgroundColor: theme.fill2, color: theme.label }]}
                />
              </View>
            </View>
          </View>

          {isEditing && onDelete && (
            <Pressable
              onPress={handleDelete}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${initialBill?.name}`}
              style={({ pressed }) => [
                styles.destructiveBtn,
                { backgroundColor: theme.dangerBg, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Text style={[TYPE.subhead, { color: theme.dangerText, fontWeight: '600' }]}>
                Remove Bill
              </Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface ConfirmSheetProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

/**
 * Monochrome Paper & Ink confirmation sheet (replaces jarring native Android Alert dialogs).
 */
export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  destructive,
  onClose,
  onConfirm,
}: ConfirmSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const handleConfirm = async () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(
        destructive
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success
      ).catch(() => {});
    }
    await onConfirm();
    onClose();
  };

  return (
    <Modal
      visible={visible}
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
          <Text style={[TYPE.headline, { color: theme.label, marginBottom: 6 }]}>{title}</Text>
          <Text style={[TYPE.subhead, { color: theme.label2, fontWeight: '400', lineHeight: 21, marginBottom: 20 }]}>
            {message}
          </Text>

          <View style={{ gap: 10 }}>
            <Pressable
              onPress={handleConfirm}
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: destructive ? theme.dangerBg : theme.accentFill,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text
                style={[
                  TYPE.subhead,
                  {
                    color: destructive ? theme.dangerText : theme.accentOnFill,
                    fontWeight: '600',
                  },
                ]}
              >
                {confirmLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.actionBtn,
                { backgroundColor: theme.fill2, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '500' }]}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.44)',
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
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sideBtn: {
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
  saveText: {
    fontSize: 14,
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 6,
  },
  twoFields: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  destructiveBtn: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  actionBtn: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
