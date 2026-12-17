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

interface AddBillSheetProps {
  visible: boolean;
  onClose: () => void;
  onSave: (bill: { name: string; amount: number; dueDay: number }) => Promise<void>;
}

export function AddBillSheet({ visible, onClose, onSave }: AddBillSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('');

  useEffect(() => {
    if (visible) {
      setName('');
      setAmount('');
      setDueDay('');
    }
  }, [visible]);

  const valid = name.trim().length > 0 && parseFloat(amount) > 0;

  const handleSave = async () => {
    const num = parseFloat(amount);
    if (!name.trim() || !num || num <= 0) return;
    const day = Math.min(28, Math.max(1, parseInt(dueDay, 10) || 1));
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await onSave({ name: name.trim(), amount: num, dueDay: day });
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
            <Text style={[TYPE.headline, { color: theme.label }]}>New Recurring Bill</Text>
            <Pressable
              onPress={handleSave}
              disabled={!valid}
              style={[styles.saveBtn, { backgroundColor: theme.accentFill, opacity: valid ? 1 : 0.35 }]}
            >
              <Text style={[styles.saveText, { color: theme.accentOnFill }]}>Add</Text>
            </Pressable>
          </View>
          <View style={{ gap: 10 }}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Bill name (e.g. Broadband, Gym)"
              placeholderTextColor={theme.placeholder}
              maxLength={32}
              autoFocus
              style={[styles.input, { backgroundColor: theme.fill2, color: theme.label }]}
            />
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="Amount"
              placeholderTextColor={theme.placeholder}
              style={[styles.input, TABULAR, { backgroundColor: theme.fill2, color: theme.label }]}
            />
            <TextInput
              value={dueDay}
              onChangeText={setDueDay}
              keyboardType="number-pad"
              placeholder="Due day of month (1–28)"
              placeholderTextColor={theme.placeholder}
              maxLength={2}
              style={[styles.input, TABULAR, { backgroundColor: theme.fill2, color: theme.label }]}
            />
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
    marginBottom: 14,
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
  input: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    fontSize: 16,
  },
});
