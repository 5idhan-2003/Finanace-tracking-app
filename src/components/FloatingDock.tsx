import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { CalendarDays, Home, List, Lock, Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RADIUS, useTheme } from '../theme/tokens';
import { TabKey } from '../types/finance';

interface FloatingDockProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onPressQuickAdd: () => void;
}

/**
 * Full-width 5-slot Paper & Ink bottom bar:
 * Home · Ledger · [ + ] · Plan · Vault
 * Generous breathing room, zero cramped text, hairline top separator.
 */
export function FloatingDock({ activeTab, onSelectTab, onPressQuickAdd }: FloatingDockProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const renderTab = (key: TabKey, label: string) => {
    const active = key === activeTab;
    const color = active ? theme.label : theme.label3;
    const strokeWidth = active ? 2.2 : 1.7;

    let icon: React.ReactNode;
    switch (key) {
      case 'overview':
        icon = <Home size={21} color={color} strokeWidth={strokeWidth} />;
        break;
      case 'ledger':
        icon = <List size={21} color={color} strokeWidth={active ? 2.3 : 1.75} />;
        break;
      case 'plan':
        icon = <CalendarDays size={21} color={color} strokeWidth={strokeWidth} />;
        break;
      case 'vault':
        icon = <Lock size={21} color={color} strokeWidth={strokeWidth} />;
        break;
    }

    return (
      <Pressable
        key={key}
        onPress={() => {
          if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
          onSelectTab(key);
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        style={({ pressed }) => [styles.slot, { opacity: pressed ? 0.65 : 1 }]}
      >
        {icon}
        <Text
          style={[
            styles.tabLabel,
            { color, fontWeight: active ? '600' : '400' },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.barOuter,
        {
          borderTopColor: theme.separator,
          backgroundColor: Platform.OS === 'ios' ? 'transparent' : theme.bg,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      {Platform.OS === 'ios' && (
        <BlurView intensity={75} tint={theme.blurTint} style={StyleSheet.absoluteFill} />
      )}
      {Platform.OS === 'ios' && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.glassBg }]} />
      )}

      <View style={styles.row}>
        {renderTab('overview', 'Home')}
        {renderTab('ledger', 'Ledger')}

        <View style={styles.centerSlot}>
          <Pressable
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              onPressQuickAdd();
            }}
            accessibilityRole="button"
            accessibilityLabel="Add Transaction"
            style={({ pressed }) => [
              styles.addBtn,
              {
                backgroundColor: theme.accentFill,
                transform: [{ scale: pressed ? 0.93 : 1 }],
              },
            ]}
          >
            <Plus size={22} color={theme.accentOnFill} strokeWidth={2.3} />
          </Pressable>
        </View>

        {renderTab('plan', 'Plan')}
        {renderTab('vault', 'Vault')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
    zIndex: 30,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
  slot: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 13,
    letterSpacing: 0.1,
  },
});
