import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Check, ChevronDown } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RADIUS, SPACE, TYPE, useTheme } from '../theme/tokens';
import { MonthOption } from '../utils/format';

interface HeaderProps {
  title: string;
  scrolled: boolean;
  showMonthPicker: boolean;
  months: MonthOption[];
  selectedMonth: MonthOption;
  onSelectMonth: (key: string) => void;
}

/**
 * Seamless single-row Apple Large Title header with compact Pull-Down Month Pill.
 * Transparent at rest; adopts translucent Liquid Glass + hairline border on scroll.
 */
export function Header({
  title,
  scrolled,
  showMonthPicker,
  months,
  selectedMonth,
  onSelectMonth,
}: HeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleToggle = () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setMenuOpen((prev) => !prev);
  };

  const handlePick = (key: string) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    onSelectMonth(key);
    setMenuOpen(false);
  };

  const topPad = Math.max(insets.top, 12) + 6;

  return (
    <>
      <View
        style={[
          styles.wrapper,
          {
            paddingTop: topPad,
            borderBottomColor: scrolled ? theme.separator : 'transparent',
            backgroundColor: scrolled && Platform.OS !== 'ios' ? theme.glassBg : 'transparent',
          },
        ]}
      >
        {scrolled && Platform.OS === 'ios' && (
          <BlurView intensity={55} tint={theme.blurTint} style={StyleSheet.absoluteFill} />
        )}

        <View style={styles.row}>
          <Text style={[TYPE.title1, { color: theme.label }]} accessibilityRole="header">
            {title}
          </Text>

          {showMonthPicker && (
            <Pressable
              onPress={handleToggle}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Select month, currently ${selectedMonth.label}`}
              style={({ pressed }) => [
                styles.monthPill,
                {
                  backgroundColor: pressed ? theme.fill2 : theme.bgCell,
                  borderColor: theme.separatorStrong,
                },
              ]}
            >
              <Text style={[styles.monthText, { color: theme.label }]}>
                {selectedMonth.shortLabel}
              </Text>
              <ChevronDown
                size={14}
                color={theme.label2}
                strokeWidth={2.1}
                style={{ transform: [{ rotate: menuOpen ? '180deg' : '0deg' }] }}
              />
            </Pressable>
          )}
        </View>
      </View>

      {/* Anchored Apple-style pull-down month popover */}
      <Modal
        visible={menuOpen}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <View
            style={[
              styles.popover,
              {
                top: topPad + 46,
                backgroundColor: theme.bgCell,
                borderColor: theme.separatorStrong,
              },
            ]}
          >
            {months.map((m) => {
              const active = m.key === selectedMonth.key;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => handlePick(m.key)}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.option,
                    { backgroundColor: pressed ? theme.fill2 : 'transparent' },
                  ]}
                >
                  <Text
                    style={[
                      TYPE.subhead,
                      { color: theme.label, fontWeight: active ? '600' : '400' },
                    ]}
                  >
                    {m.label}
                  </Text>
                  {active && <Check size={16} color={theme.label} strokeWidth={2.2} />}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    zIndex: 20,
    paddingHorizontal: SPACE[5],
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingLeft: 12,
    paddingRight: 10,
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  monthText: {
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  popover: {
    position: 'absolute',
    right: SPACE[5],
    minWidth: 196,
    padding: 5,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
});
