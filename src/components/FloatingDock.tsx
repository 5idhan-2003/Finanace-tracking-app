import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { CalendarDays, LayoutGrid, List, Lock, Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RADIUS, SPACE, useTheme } from '../theme/tokens';
import { TabKey } from '../types/finance';

interface FloatingDockProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onPressQuickAdd: () => void;
}

const TABS: { key: TabKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'ledger', label: 'Ledger' },
  { key: 'plan', label: 'Plan' },
  { key: 'vault', label: 'Vault' },
];

/**
 * Floating Liquid Glass pill tab bar (navigation only) + separate circular Quick-Add button.
 * Follows Apple HIG tab-bars.md › Best practices & Phone (iOS).
 */
export function FloatingDock({ activeTab, onSelectTab, onPressQuickAdd }: FloatingDockProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const renderIcon = (key: TabKey, active: boolean) => {
    const color = active ? theme.label : theme.label2;
    const strokeWidth = active ? 2.2 : 1.75;
    const fill = active ? color : 'none';
    switch (key) {
      case 'overview':
        return <LayoutGrid size={20} color={color} strokeWidth={strokeWidth} fill={fill} />;
      case 'ledger':
        return <List size={20} color={color} strokeWidth={active ? 2.4 : 1.8} />;
      case 'plan':
        return <CalendarDays size={20} color={color} strokeWidth={strokeWidth} />;
      case 'vault':
        return <Lock size={20} color={color} strokeWidth={strokeWidth} />;
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dock, { bottom: Math.max(insets.bottom, 12) + 4 }]}
    >
      <View
        style={[
          styles.pillOuter,
          {
            borderColor: theme.glassBorder,
            backgroundColor: Platform.OS === 'ios' ? 'transparent' : theme.glassBg,
          },
        ]}
      >
        {Platform.OS === 'ios' && (
          <BlurView intensity={70} tint={theme.blurTint} style={StyleSheet.absoluteFill} />
        )}
        <View style={[styles.pillInner, { backgroundColor: Platform.OS === 'ios' ? theme.glassBg : 'transparent' }]}>
          {TABS.map((tab) => {
            const active = tab.key === activeTab;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
                  onSelectTab(tab.key);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.tabBtn,
                  active && { backgroundColor: theme.fill2 },
                ]}
              >
                {renderIcon(tab.key, active)}
                <Text
                  style={[
                    styles.tabLabel,
                    { color: active ? theme.label : theme.label2, fontWeight: active ? '600' : '500' },
                  ]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        onPress={() => {
          if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          onPressQuickAdd();
        }}
        accessibilityRole="button"
        accessibilityLabel="Add Transaction"
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: theme.accentFill,
            transform: [{ scale: pressed ? 0.93 : 1 }],
          },
        ]}
      >
        <Plus size={24} color={theme.accentOnFill} strokeWidth={2.3} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: SPACE[4],
    right: SPACE[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 30,
  },
  pillOuter: {
    flex: 1,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  pillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 48,
    minWidth: 44,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 13,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 9,
  },
});
