import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
} from "lucide-react-native";
import {
  addDaysISO,
  dateToISO,
  isoToDate,
  resolveWeekStartsOn,
  todayISO,
  type WeekStartsOnSetting,
} from "@macrohard-todo/core";
import { usePalette } from "../theme/colors";

interface DatePickerSheetProps {
  visible: boolean;
  value?: string;
  timeValue?: string;
  weekStartsOn: WeekStartsOnSetting;
  onClose: () => void;
  onConfirm: (dueDate: string | undefined, dueTime: string | undefined) => void;
}

const WEEK_BASE = ["日", "一", "二", "三", "四", "五", "六"];
const QUICK_TIMES = ["09:00", "12:00", "15:00", "18:00", "21:00"];

export function DatePickerSheet({
  visible,
  value,
  timeValue,
  weekStartsOn,
  onClose,
  onConfirm,
}: DatePickerSheetProps) {
  const palette = usePalette();
  const today = todayISO();
  const initialDate = value ? isoToDate(value) : new Date();

  const [cursorYear, setCursorYear] = useState(initialDate.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | undefined>(value);
  const [selectedTime, setSelectedTime] = useState<string | undefined>(timeValue);

  useEffect(() => {
    if (!visible) return;
    const base = value ? isoToDate(value) : new Date();
    setCursorYear(base.getFullYear());
    setCursorMonth(base.getMonth());
    setSelectedDate(value);
    setSelectedTime(timeValue);
  }, [visible, value, timeValue]);

  const firstDay = useMemo(() => resolveWeekStartsOn(weekStartsOn), [weekStartsOn]);

  const cells = useMemo(() => {
    const first = new Date(cursorYear, cursorMonth, 1);
    const offset = (first.getDay() - firstDay + 7) % 7;
    const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate();
    const out: ({ iso: string; day: number } | null)[] = [];
    for (let i = 0; i < offset; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      out.push({
        iso: dateToISO(new Date(cursorYear, cursorMonth, d)),
        day: d,
      });
    }
    return out;
  }, [cursorYear, cursorMonth, firstDay]);

  const shiftMonth = (delta: number) => {
    const next = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(next.getFullYear());
    setCursorMonth(next.getMonth());
  };

  const quickPick = (iso: string) => {
    onConfirm(iso, selectedTime);
    onClose();
  };

  const weekHeaders = useMemo(
    () => Array.from({ length: 7 }, (_, i) => WEEK_BASE[(firstDay + i) % 7]),
    [firstDay],
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: palette.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: palette.text }]}>
              设置截止日期
            </Text>
            <View style={styles.headerRight}>
              {value ? (
                <Pressable
                  onPress={() => {
                    onConfirm(undefined, undefined);
                    onClose();
                  }}
                  hitSlop={10}
                >
                  <Text style={{ color: palette.danger, fontSize: 15 }}>清除</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => {
                  onConfirm(selectedDate ?? today, selectedTime);
                  onClose();
                }}
                hitSlop={10}
              >
                <Text style={{ color: palette.accent, fontSize: 15, fontWeight: "600" }}>
                  保存
                </Text>
              </Pressable>
            </View>
          </View>

          {/* 快捷选项 */}
          <View style={styles.quickRow}>
            {[
              { label: "今天", iso: today },
              { label: "明天", iso: addDaysISO(today, 1) },
              { label: "后天", iso: addDaysISO(today, 2) },
              { label: "下周", iso: addDaysISO(today, 7) },
            ].map((item) => {
              const active = selectedDate === item.iso;
              return (
                <Pressable
                  key={item.label}
                  style={[
                    styles.quickChip,
                    {
                      backgroundColor: active ? palette.accent : palette.bgGrouped,
                    },
                  ]}
                  onPress={() => quickPick(item.iso)}
                >
                  <CalendarIcon
                    size={13}
                    color={active ? "#ffffff" : palette.textSecondary}
                  />
                  <Text
                    style={{
                      fontSize: 13.5,
                      fontWeight: "500",
                      color: active ? "#ffffff" : palette.text,
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* 月份切换 */}
          <View style={styles.monthBar}>
            <Pressable onPress={() => shiftMonth(-1)} hitSlop={10}>
              <ChevronLeft size={20} color={palette.text} />
            </Pressable>
            <Text style={[styles.monthTitle, { color: palette.text }]}>
              {cursorYear}年{cursorMonth + 1}月
            </Text>
            <Pressable onPress={() => shiftMonth(1)} hitSlop={10}>
              <ChevronRight size={20} color={palette.text} />
            </Pressable>
          </View>

          {/* 星期表头 */}
          <View style={styles.gridRow}>
            {weekHeaders.map((w) => (
              <Text
                key={w}
                style={[styles.weekCell, { color: palette.textMuted }]}
              >
                {w}
              </Text>
            ))}
          </View>

          {/* 日历网格 */}
          <View style={styles.gridWrap}>
            {cells.map((cell, idx) => {
              if (!cell) {
                return <View key={`e-${idx}`} style={styles.dayCell} />;
              }
              const isSelected = selectedDate === cell.iso;
              const isToday = cell.iso === today;
              return (
                <Pressable
                  key={cell.iso}
                  style={styles.dayCell}
                  onPress={() => setSelectedDate(cell.iso)}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      isSelected && { backgroundColor: palette.accent },
                      !isSelected &&
                        isToday && {
                          borderWidth: 1.5,
                          borderColor: palette.accent,
                        },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 14.5,
                        fontWeight: isSelected || isToday ? "600" : "400",
                        color: isSelected
                          ? "#ffffff"
                          : isToday
                            ? palette.accent
                            : palette.text,
                      }}
                    >
                      {cell.day}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* 可选截止时间 */}
          <View style={[styles.timeSection, { borderTopColor: palette.border }]}>
            <View style={styles.timeHeader}>
              <Clock size={14} color={palette.textSecondary} />
              <Text style={[styles.timeLabel, { color: palette.textSecondary }]}>
                截止时间（可选）
              </Text>
              {selectedTime ? (
                <Pressable
                  onPress={() => setSelectedTime(undefined)}
                  hitSlop={8}
                  style={styles.clearTimeBtn}
                >
                  <X size={13} color={palette.textMuted} />
                  <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                    不限时间
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <View style={styles.quickRow}>
              {QUICK_TIMES.map((t) => {
                const active = selectedTime === t;
                return (
                  <Pressable
                    key={t}
                    style={[
                      styles.timeChip,
                      {
                        backgroundColor: active ? palette.accent : palette.bgGrouped,
                      },
                    ]}
                    onPress={() => setSelectedTime(active ? undefined : t)}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "500",
                        color: active ? "#ffffff" : palette.text,
                      }}
                    >
                      {t}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.42)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  quickRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  quickChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  monthBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  monthTitle: {
    fontSize: 15.5,
    fontWeight: "600",
  },
  gridRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  weekCell: {
    width: "14.285%",
    textAlign: "center",
    fontSize: 12.5,
    fontWeight: "500",
  },
  gridWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.285%",
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  timeSection: {
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  timeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  timeLabel: {
    fontSize: 13,
    fontWeight: "500",
    flex: 1,
  },
  clearTimeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  timeChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
});
