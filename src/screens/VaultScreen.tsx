import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Sharing from 'expo-sharing';
import { Download, RotateCcw, Trash2 } from 'lucide-react-native';
import { ConfirmSheet } from '../components/PlanSheets';
import { useFinance } from '../store/FinanceContext';
import { RADIUS, TYPE, useTheme } from '../theme/tokens';
import { CURRENCIES, CurrencyCode, ThemeMode } from '../types/finance';

interface VaultScreenProps {
  onToast: (message: string) => void;
}

export function VaultScreen({ onToast }: VaultScreenProps) {
  const theme = useTheme();
  const { snapshot, setCurrency, setAppLock, setThemeMode, resetDemoData, clearAllTransactions } = useFinance();
  const [confirmKind, setConfirmKind] = useState<'reset' | 'clear' | null>(null);

  const handleToggleAppLock = async (next: boolean) => {
    if (Platform.OS === 'web') {
      await setAppLock(next);
      onToast(next ? 'Biometric lock enabled (mobile)' : 'Biometric lock off');
      return;
    }

    if (next) {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!compatible || !enrolled) {
        onToast('Set up Face ID or Fingerprint in system settings');
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Confirm to enable App Lock',
        cancelLabel: 'Cancel',
      });
      if (!res.success) return;
    }

    await setAppLock(next);
    onToast(next ? 'Biometric lock enabled' : 'Biometric lock off');
  };

  const shareTextFile = async (filename: string, content: string, mimeType: string) => {
    try {
      if (Platform.OS === 'web') {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        onToast(`Exported ${filename}`);
        return;
      }

      const file = new File(Paths.cache, filename);
      file.create({ overwrite: true });
      file.write(content);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: `Export ${filename}` });
      } else {
        onToast(`Saved ${filename}`);
      }
    } catch {
      onToast('Could not export file on this device');
    }
  };

  const handleExportJson = () => {
    shareTextFile('kakei-finance-backup.json', JSON.stringify(snapshot, null, 2), 'application/json');
  };

  const handleExportCsv = () => {
    const header = ['Date', 'Type', 'Category', 'Note', 'Amount', 'Currency'];
    const rows = snapshot.transactions.map((t) => [
      t.date,
      t.type,
      t.category,
      `"${(t.note || '').replace(/"/g, '""')}"`,
      String(t.amount),
      snapshot.settings.currency,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    shareTextFile('kakei-transactions.csv', csv, 'text/csv');
  };

  const confirmResetDemo = () => setConfirmKind('reset');
  const confirmClearAll = () => setConfirmKind('clear');

  return (
    <View>
      {/* Local-First Storage Statement */}
      <View style={styles.introSection}>
        <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '600' }]}>
          Local-First Vault
        </Text>
        <Text style={[TYPE.footnote, { color: theme.label2, lineHeight: 20, marginTop: 4 }]}>
          Every transaction, budget, and bill lives strictly on this device in local SQLite. No account, no cloud server, no tracking.
        </Text>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* Appearance */}
      <View style={styles.section}>
        <Text style={[TYPE.subhead, styles.sectionTitle, { color: theme.label }]}>Appearance</Text>
        <View style={[styles.segmented, { backgroundColor: theme.segmentTrack }]}>
          {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => {
            const active = (snapshot.settings.themeMode || 'system') === mode;
            const label = mode === 'system' ? 'System' : mode === 'light' ? 'Light' : 'Dark';
            return (
              <Pressable
                key={mode}
                onPress={async () => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                  await setThemeMode(mode);
                  onToast(`Theme set to ${label}`);
                }}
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
                    { color: active ? theme.label : theme.label2, fontWeight: active ? '600' : '500' },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* Security */}
      <View style={styles.section}>
        <Text style={[TYPE.subhead, styles.sectionTitle, { color: theme.label }]}>Security</Text>
        <View style={styles.row}>
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.label, fontWeight: '500' }]}>App Lock</Text>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>
              Require Face ID or Fingerprint
            </Text>
          </View>
          <Switch
            value={snapshot.settings.appLock}
            onValueChange={handleToggleAppLock}
            trackColor={{ false: theme.switchOff, true: theme.switchOn }}
            thumbColor={snapshot.settings.appLock ? theme.accentOnFill : '#ffffff'}
          />
        </View>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* Currency */}
      <View style={styles.section}>
        <Text style={[TYPE.subhead, styles.sectionTitle, { color: theme.label }]}>Currency</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => {
            const active = code === snapshot.settings.currency;
            return (
              <Pressable
                key={code}
                onPress={async () => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                  await setCurrency(code);
                  onToast(`Currency set to ${code}`);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.accentFill : 'transparent',
                    borderColor: active ? 'transparent' : theme.separatorStrong,
                  },
                ]}
              >
                <Text
                  style={[
                    TYPE.footnote,
                    { color: active ? theme.accentOnFill : theme.label, fontWeight: '500' },
                  ]}
                >
                  {CURRENCIES[code].label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={[styles.sectionDivider, { backgroundColor: theme.separator }]} />

      {/* Backup & Data */}
      <View style={styles.section}>
        <Text style={[TYPE.subhead, styles.sectionTitle, { color: theme.label }]}>Backup &amp; Data</Text>

        <Pressable
          onPress={handleExportJson}
          style={({ pressed }) => [styles.row, { opacity: pressed ? 0.55 : 1 }]}
        >
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.label }]}>Export JSON Backup</Text>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Full portable snapshot of your ledger</Text>
          </View>
          <Download size={17} color={theme.label2} strokeWidth={1.9} />
        </Pressable>

        <View style={[styles.innerDivider, { backgroundColor: theme.separator }]} />

        <Pressable
          onPress={handleExportCsv}
          style={({ pressed }) => [styles.row, { opacity: pressed ? 0.55 : 1 }]}
        >
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.label }]}>Export CSV</Text>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Spreadsheet-ready transactions</Text>
          </View>
          <Download size={17} color={theme.label2} strokeWidth={1.9} />
        </Pressable>

        <View style={[styles.innerDivider, { backgroundColor: theme.separator }]} />

        <Pressable
          onPress={confirmResetDemo}
          style={({ pressed }) => [styles.row, { opacity: pressed ? 0.55 : 1 }]}
        >
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.label }]}>Reset Demo Data</Text>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Restore sample transactions</Text>
          </View>
          <RotateCcw size={17} color={theme.label2} strokeWidth={1.9} />
        </Pressable>

        <View style={[styles.innerDivider, { backgroundColor: theme.separator }]} />

        <Pressable
          onPress={confirmClearAll}
          style={({ pressed }) => [styles.row, { opacity: pressed ? 0.55 : 1 }]}
        >
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.dangerText }]}>Clear All Entries</Text>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Start fresh with an empty ledger</Text>
          </View>
          <Trash2 size={17} color={theme.dangerText} strokeWidth={1.9} />
        </Pressable>
      </View>

      <ConfirmSheet
        visible={confirmKind !== null}
        title={confirmKind === 'clear' ? 'Clear All Entries' : 'Reset Demo Data'}
        message={
          confirmKind === 'clear'
            ? 'Delete all logged transactions so you can begin with a clean ledger?'
            : 'Replace your current entries with fresh sample transactions across recent months?'
        }
        confirmLabel={confirmKind === 'clear' ? 'Clear All' : 'Reset Data'}
        destructive={confirmKind === 'clear'}
        onClose={() => setConfirmKind(null)}
        onConfirm={async () => {
          if (confirmKind === 'clear') {
            await clearAllTransactions();
            onToast('Ledger cleared');
          } else {
            await resetDemoData();
            onToast('Demo data restored');
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  introSection: {
    paddingTop: 6,
    paddingBottom: 20,
  },
  sectionDivider: {
    height: StyleSheet.hairlineWidth,
  },
  section: {
    paddingVertical: 20,
  },
  sectionTitle: {
    fontWeight: '600',
    marginBottom: 12,
  },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    minHeight: 54,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowMain: {
    flex: 1,
    gap: 2,
  },
  innerDivider: {
    height: StyleSheet.hairlineWidth,
  },
  chipsRow: {
    gap: 8,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
