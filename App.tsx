import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { StatusBar } from 'expo-status-bar';
import { Lock } from 'lucide-react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FloatingDock } from './src/components/FloatingDock';
import { Header } from './src/components/Header';
import { QuickAddSheet } from './src/components/QuickAddSheet';
import { TransactionDetailSheet } from './src/components/TransactionDetailSheet';
import { LedgerScreen } from './src/screens/LedgerScreen';
import { OverviewScreen } from './src/screens/OverviewScreen';
import { PlanScreen } from './src/screens/PlanScreen';
import { VaultScreen } from './src/screens/VaultScreen';
import { FinanceProvider, useFinance } from './src/store/FinanceContext';
import { RADIUS, SPACE, TYPE, useTheme } from './src/theme/tokens';
import { TabKey, Transaction } from './src/types/finance';

const TAB_TITLES: Record<TabKey, string> = {
  overview: 'Overview',
  ledger: 'Ledger',
  plan: 'Plan',
  vault: 'Vault',
};

function MainShell() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {
    ready,
    snapshot,
    months,
    selectedMonth,
    setSelectedMonthKey,
    addTransaction,
    deleteTransaction,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [scrolled, setScrolled] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const lockCheckedRef = useRef(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const authenticate = useCallback(async () => {
    if (Platform.OS === 'web') {
      setLocked(false);
      return;
    }
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Kakei',
      cancelLabel: 'Cancel',
    });
    if (res.success) setLocked(false);
  }, []);

  useEffect(() => {
    if (ready && !lockCheckedRef.current) {
      lockCheckedRef.current = true;
      if (snapshot.settings.appLock && Platform.OS !== 'web') {
        setLocked(true);
        authenticate();
      }
    }
  }, [ready, snapshot.settings.appLock, authenticate]);

  const handleSelectTab = (tab: TabKey) => {
    setActiveTab(tab);
    setScrolled(false);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const isNowScrolled = e.nativeEvent.contentOffset.y > 6;
    if (isNowScrolled !== scrolled) setScrolled(isNowScrolled);
  };

  if (!ready) {
    return (
      <View style={[styles.centerScreen, { backgroundColor: theme.bgGrouped }]}>
        <ActivityIndicator color={theme.label} />
      </View>
    );
  }

  if (locked) {
    return (
      <View style={[styles.centerScreen, { backgroundColor: theme.bgGrouped, padding: SPACE[6] }]}>
        <View style={[styles.lockCircle, { backgroundColor: theme.fill2 }]}>
          <Lock size={28} color={theme.label} strokeWidth={1.8} />
        </View>
        <Text style={[TYPE.title2, { color: theme.label, marginTop: 16 }]}>Kakei Locked</Text>
        <Text style={[TYPE.subhead, { color: theme.label2, fontWeight: '400', marginTop: 6, marginBottom: 24 }]}>
          Unlock to view your local finance vault.
        </Text>
        <Pressable
          onPress={authenticate}
          style={[styles.unlockBtn, { backgroundColor: theme.accentFill }]}
        >
          <Text style={[TYPE.subhead, { color: theme.accentOnFill, fontWeight: '600' }]}>Unlock</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bgGrouped }]}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />

      <Header
        title={TAB_TITLES[activeTab]}
        scrolled={scrolled}
        showMonthPicker={activeTab !== 'vault'}
        months={months}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonthKey}
      />

      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 96 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {activeTab === 'overview' && (
          <OverviewScreen
            onNavigate={handleSelectTab}
            onSelectTransaction={setSelectedTx}
          />
        )}
        {activeTab === 'ledger' && <LedgerScreen onSelectTransaction={setSelectedTx} />}
        {activeTab === 'plan' && <PlanScreen onToast={showToast} />}
        {activeTab === 'vault' && <VaultScreen onToast={showToast} />}
      </ScrollView>

      <FloatingDock
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onPressQuickAdd={() => setQuickAddOpen(true)}
      />

      {/* Toast */}
      {toast && (
        <View
          pointerEvents="none"
          style={[
            styles.toastWrap,
            { top: Math.max(insets.top, 12) + 56 },
          ]}
        >
          <View style={[styles.toastPill, { backgroundColor: theme.accentFill }]}>
            <Text style={[TYPE.footnote, { color: theme.accentOnFill, fontWeight: '600' }]}>
              {toast}
            </Text>
          </View>
        </View>
      )}

      {/* Sheets */}
      <QuickAddSheet
        visible={quickAddOpen}
        currency={snapshot.settings.currency}
        onClose={() => setQuickAddOpen(false)}
        onSave={async (entry) => {
          await addTransaction(entry);
          showToast(entry.type === 'income' ? 'Income saved' : 'Expense saved');
        }}
      />

      <TransactionDetailSheet
        transaction={selectedTx}
        currency={snapshot.settings.currency}
        onClose={() => setSelectedTx(null)}
        onDelete={async (id) => {
          await deleteTransaction(id);
          showToast('Entry deleted');
        }}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <FinanceProvider>
        <MainShell />
      </FinanceProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: SPACE[4],
    paddingTop: 6,
  },
  lockCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockBtn: {
    minHeight: 46,
    paddingHorizontal: 28,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 60,
  },
  toastPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
});
