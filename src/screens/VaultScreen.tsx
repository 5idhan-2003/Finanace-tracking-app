import React from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Sharing from 'expo-sharing';
import { Download, RotateCcw, Trash2 } from 'lucide-react-native';
import { useFinance } from '../store/FinanceContext';
import { RADIUS, SPACE, TYPE, useTheme } from '../theme/tokens';
import { CURRENCIES, CurrencyCode } from '../types/finance';

interface VaultScreenProps {
  onToast: (message: string) => void;
}

export function VaultScreen({ onToast }: VaultScreenProps) {
  const theme = useTheme();
  const { snapshot, setCurrency, setAppLock, resetDemoData, clearAllTransactions } = useFinance();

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
        Alert.alert(
          'Biometrics Unavailable',
          'Set up Face ID, Touch ID, or device biometrics in system settings first.'
        );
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
      Alert.alert('Export Failed', 'Could not create the export file on this device.');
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

  const confirmResetDemo = () => {
    Alert.alert('Reset Demo Data', 'Replace current entries with fresh sample transactions?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        onPress: async () => {
          await resetDemoData();
          onToast('Demo data restored');
        },
      },
    ]);
  };

  const confirmClearAll = () => {
    Alert.alert('Start Fresh', 'Delete all transactions so you can begin with an empty ledger?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear All',
        style: 'destructive',
        onPress: async () => {
          await clearAllTransactions();
          onToast('Ledger cleared');
        },
      },
    ]);
  };

  return (
    <View>
      {/* Local-First Storage Statement */}
      <View style={[styles.card, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
        <View style={styles.eyebrowRow}>
          <Text style={[TYPE.caption1, { color: theme.label2, letterSpacing: 0.5 }]}>
            LOCAL-FIRST STORAGE
          </Text>
          <View style={[styles.solidBadge, { backgroundColor: theme.accentFill }]}>
            <Text style={[TYPE.caption2, { color: theme.accentOnFill }]}>Private</Text>
          </View>
        </View>
        <Text style={[TYPE.subhead, { color: theme.label2, fontWeight: '400', lineHeight: 21, marginTop: 6 }]}>
          Every transaction, budget, and bill lives strictly on this device in local SQLite. No account, no cloud server, no tracking.
        </Text>
      </View>

      {/* Security */}
      <Text style={[TYPE.footnote, styles.sectionTitle, { color: theme.label2 }]}>SECURITY</Text>
      <View style={[styles.listCard, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
        <View style={styles.row}>
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.label }]}>App Lock</Text>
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

      {/* Currency */}
      <Text style={[TYPE.footnote, styles.sectionTitle, { color: theme.label2 }]}>CURRENCY</Text>
      <View style={[styles.card, { backgroundColor: theme.bgCell, borderColor: theme.separator, paddingVertical: 12 }]}>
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
                    backgroundColor: active ? theme.accentFill : theme.bgCell,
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

      {/* Backup & Data */}
      <Text style={[TYPE.footnote, styles.sectionTitle, { color: theme.label2 }]}>BACKUP &amp; DATA</Text>
      <View style={[styles.listCard, { backgroundColor: theme.bgCell, borderColor: theme.separator }]}>
        <Pressable
          onPress={handleExportJson}
          style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.fill2 : 'transparent' }]}
        >
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.label }]}>Export JSON Backup</Text>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Full portable snapshot of your ledger</Text>
          </View>
          <Download size={17} color={theme.label2} strokeWidth={1.9} />
        </Pressable>

        <View style={[styles.divider, { backgroundColor: theme.separator }]} />

        <Pressable
          onPress={handleExportCsv}
          style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.fill2 : 'transparent' }]}
        >
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.label }]}>Export CSV</Text>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Spreadsheet-ready transactions</Text>
          </View>
          <Download size={17} color={theme.label2} strokeWidth={1.9} />
        </Pressable>

        <View style={[styles.divider, { backgroundColor: theme.separator }]} />

        <Pressable
          onPress={confirmResetDemo}
          style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.fill2 : 'transparent' }]}
        >
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.label }]}>Reset Demo Data</Text>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Restore sample transactions</Text>
          </View>
          <RotateCcw size={17} color={theme.label2} strokeWidth={1.9} />
        </Pressable>

        <View style={[styles.divider, { backgroundColor: theme.separator }]} />

        <Pressable
          onPress={confirmClearAll}
          style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.fill2 : 'transparent' }]}
        >
          <View style={styles.rowMain}>
            <Text style={[TYPE.subhead, { color: theme.dangerText }]}>Clear All Entries</Text>
            <Text style={[TYPE.footnote, { color: theme.label2 }]}>Start fresh with an empty ledger</Text>
          </View>
          <Trash2 size={17} color={theme.dangerText} strokeWidth={1.9} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    marginBottom: 16,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  solidBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  sectionTitle: {
    fontWeight: '600',
    letterSpacing: 0.5,
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  listCard: {
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: 18,
  },
  row: {
    minHeight: 58,
    paddingHorizontal: SPACE[4],
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowMain: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: SPACE[4],
  },
  chipsRow: {
    gap: 8,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
