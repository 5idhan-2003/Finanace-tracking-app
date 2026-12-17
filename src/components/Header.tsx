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
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RADIUS, SPACE, TABULAR, TYPE, useTheme } from '../theme/tokens';
import { getCurrentMonthKey, MonthOption } from '../utils/format';

interface HeaderProps {
  title: string;
  scrolled: boolean;
  showMonthPicker: boolean;
  selectedMonth: MonthOption;
  activeMonthKeys: Set<string>;
  onSelectMonth: (key: string) => void;
}

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr',
  'May', 'Jun', 'Jul', 'Aug',
  'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Seamless single-row Apple Large Title header with full Year + 12-Month Calendar Picker.
 */
export function Header({
  title,
  scrolled,
  showMonthPicker,
  selectedMonth,
  activeMonthKeys,
  onSelectMonth,
}: HeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(selectedMonth.key.slice(0, 4)));

  const currentMonthKey = getCurrentMonthKey();

  const handleToggle = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    if (!menuOpen) {
      setPickerYear(Number(selectedMonth.key.slice(0, 4)));
    }
    setMenuOpen((prev) => !prev);
  };

  const handlePick = (key: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    onSelectMonth(key);
    setMenuOpen(false);
  };

  const stepYear = (delta: number) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    setPickerYear((y) => y + delta);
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
              <Text style={[styles.monthText, TABULAR, { color: theme.label }]}>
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

      {/* Full Year + 4x3 Month Calendar Grid Popover */}
      <Modal
        visible={menuOpen}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <Pressable
            onPress={() => {}}
            style={[
              styles.popover,
              {
                top: topPad + 48,
                backgroundColor: theme.bgCell,
                borderColor: theme.separatorStrong,
              },
            ]}
          >
            {/* Year Navigation Row */}
            <View style={styles.yearRow}>
              <Pressable
                onPress={() => stepYear(-1)}
                accessibilityRole="button"
                accessibilityLabel="Previous year"
                style={({ pressed }) => [
                  styles.yearBtn,
                  { backgroundColor: pressed ? theme.fill2 : 'transparent' },
                ]}
              >
                <ChevronLeft size={18} color={theme.label} strokeWidth={2} />
              </Pressable>

              <Text style={[TYPE.headline, TABULAR, { color: theme.label }]}>{pickerYear}</Text>

              <Pressable
                onPress={() => stepYear(1)}
                accessibilityRole="button"
                accessibilityLabel="Next year"
                style={({ pressed }) => [
                  styles.yearBtn,
                  { backgroundColor: pressed ? theme.fill2 : 'transparent' },
                ]}
              >
                <ChevronRight size={18} color={theme.label} strokeWidth={2} />
              </Pressable>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.separator }]} />

            {/* 4x3 Month Grid */}
            <View style={styles.grid}>
              {MONTH_SHORT_NAMES.map((name, idx) => {
                const key = `${pickerYear}-${String(idx + 1).padStart(2, '0')}`;
                const isSelected = key === selectedMonth.key;
                const isCurrent = key === currentMonthKey;
                const hasData = activeMonthKeys.has(key);

                return (
                  <View key={key} style={styles.gridCell}>
                    <Pressable
                      onPress={() => handlePick(key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${name} ${pickerYear}`}
                      style={({ pressed }) => [
                        styles.monthCellBtn,
                        {
                          backgroundColor: isSelected
                            ? theme.accentFill
                            : pressed
                              ? theme.fill2
                              : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          TYPE.footnote,
                          {
                            color: isSelected
                              ? theme.accentOnFill
                              : isCurrent
                                ? theme.label
                                : theme.label2,
                            fontWeight: isSelected || isCurrent ? '600' : '500',
                          },
                        ]}
                      >
                        {name}
                      </Text>
                      <View
                        style={[
                          styles.dataDot,
                          {
                            backgroundColor: hasData
                              ? isSelected
                                ? theme.accentOnFill
                                : theme.label3
                              : 'transparent',
                          },
                        ]}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <View style={[styles.divider, { backgroundColor: theme.separator }]} />

            {/* Jump to Current Month */}
            <Pressable
              onPress={() => handlePick(currentMonthKey)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.todayBtn,
                { backgroundColor: pressed ? theme.fill2 : 'transparent' },
              ]}
            >
              <Text style={[TYPE.footnote, { color: theme.label, fontWeight: '600' }]}>
                This Month
              </Text>
            </Pressable>
          </Pressable>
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
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  popover: {
    position: 'absolute',
    right: SPACE[5],
    width: 284,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 12,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  yearBtn: {
    width: 44,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
  },
  gridCell: {
    width: '25%',
    padding: 3,
  },
  monthCellBtn: {
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dataDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  todayBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
