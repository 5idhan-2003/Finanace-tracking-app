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
      setRaw(initialAmount > 0 ? String(initialAmount) : '');
      const t = setTimeout(() => inputRef.current?.focus(), 180);
      return () => clearTimeout(t);
    }
  }, [visible, initialAmount]);

  const parsed = raw.trim() === '' ? 0 : parseFloat(raw);
  const valid = !Number.isNaN(parsed) && parsed >= 0;

  const handleSave = async () => {
    if (!valid) return;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await onSave(parsed);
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
            placeholder="Enter amount (leave blank to clear)"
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

interface DoubleConfirmDeleteSheetProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

/**
 * 2-Step Monochrome Double Confirmation Sheet for irreversible Clear All Data.
 * Step 1: Warning & Continue -> Step 2: Type "DELETE" to unlock permanent wipe.
 */
export function DoubleConfirmDeleteSheet({
  visible,
  onClose,
  onConfirm,
}: DoubleConfirmDeleteSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<1 | 2>(1);
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (visible) {
      setStep(1);
      setTyped('');
    }
  }, [visible]);

  const canDelete = typed.trim().toUpperCase() === 'DELETE';

  const handleFinalConfirm = async () => {
    if (!canDelete) return;
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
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

          {step === 1 ? (
            <>
              <Text style={[TYPE.caption1, { color: theme.dangerText, marginBottom: 4 }]}>
                STEP 1 OF 2
              </Text>
              <Text style={[TYPE.headline, { color: theme.label, marginBottom: 6 }]}>
                Clear All Data?
              </Text>
              <Text
                style={[
                  TYPE.subhead,
                  { color: theme.label2, fontWeight: '400', lineHeight: 21, marginBottom: 20 },
                ]}
              >
                This will permanently remove all transactions, recurring bills, monthly budget, and category limits from this device. Export a JSON or CSV backup first if you want a copy.
              </Text>

              <View style={{ gap: 10 }}>
                <Pressable
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                    setStep(2);
                  }}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    { backgroundColor: theme.dangerBg, opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <Text style={[TYPE.subhead, { color: theme.dangerText, fontWeight: '600' }]}>
                    Continue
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
            </>
          ) : (
            <>
              <Text style={[TYPE.caption1, { color: theme.dangerText, marginBottom: 4 }]}>
                STEP 2 OF 2 · FINAL CONFIRMATION
              </Text>
              <Text style={[TYPE.headline, { color: theme.label, marginBottom: 6 }]}>
                Confirm Permanent Delete
              </Text>
              <Text
                style={[
                  TYPE.subhead,
                  { color: theme.label2, fontWeight: '400', lineHeight: 21, marginBottom: 14 },
                ]}
              >
                This action cannot be undone. Type DELETE below to erase everything.
              </Text>

              <TextInput
                value={typed}
                onChangeText={setTyped}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder="Type DELETE"
                placeholderTextColor={theme.placeholder}
                style={[
                  styles.input,
                  { backgroundColor: theme.fill2, color: theme.label, marginBottom: 16 },
                ]}
              />

              <View style={{ gap: 10 }}>
                <Pressable
                  onPress={handleFinalConfirm}
                  disabled={!canDelete}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    {
                      backgroundColor: theme.dangerBg,
                      opacity: !canDelete ? 0.35 : pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Text style={[TYPE.subhead, { color: theme.dangerText, fontWeight: '600' }]}>
                    Delete Everything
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
            </>
          )}
        </View>
      </KeyboardAvoidingView>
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
