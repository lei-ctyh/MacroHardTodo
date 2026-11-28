import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Calendar as CalendarIcon,
  CalendarDays,
  CalendarRange,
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
  initialMode?: "presets" | "calendar";
  onClose: () => void;
  onConfirm: (dueDate: string | undefined, dueTime: string | undefined) => void;
}

const WEEK_SHORT = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const QUICK_TIMES = ["09:00", "12:00", "15:00", "18:00", "21:00"];
const LUNAR_DAYS = [
  "",
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十",
];

let lunarFormatter: Intl.DateTimeFormat | null | undefined;
function getLunarDayLabel(d: Date): string {
  try {
    if (lunarFormatter === undefined) {
      lunarFormatter = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
        day: "numeric",
      });
    }
    if (!lunarFormatter) return "";
    const raw = lunarFormatter.format(d);
    const num = Number(raw.replace(/[^\d]/g, ""));
    if (num >= 1 && num <= 30) return LUNAR_DAYS[num];
    return raw.length <= 2 ? raw : "";
  } catch {
    lunarFormatter = null;
    return "";
  }
}

function nextMondayISO(fromISO: string): string {
  const d = isoToDate(fromISO);
  const diff = (8 - d.getDay()) % 7 || 7;
  return addDaysISO(fromISO, diff);
}

export function DatePickerSheet({
  visible,
  value,
  timeValue,
  weekStartsOn,
  initialMode = "presets",
  onClose,
  onConfirm,
}: DatePickerSheetProps) {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const today = todayISO();
  const initialDate = value ? isoToDate(value) : new Date();

  const [mode, setMode] = useState<"presets" | "calendar">(initialMode);
  const [cursorYear, setCursorYear] = useState(initialDate.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | undefined>(value);
  const [selectedTime, setSelectedTime] = useState<string | undefined>(timeValue);

  useEffect(() => {
    if (!visible) return;
    setMode(initialMode);
    const base = value ? isoToDate(value) : new Date();
    setCursorYear(base.getFullYear());
    setCursorMonth(base.getMonth());
    setSelectedDate(value ?? today);
    setSelectedTime(timeValue);
  }, [visible, value, timeValue, initialMode, today]);

  const firstDay = useMemo(
    () => resolveWeekStartsOn(weekStartsOn),
    [weekStartsOn],
  );

  const weekHeaders = useMemo(
    () => Array.from({ length: 7 }, (_, i) => WEEK_SHORT[(firstDay + i) % 7]),
    [firstDay],
  );

  const cells = useMemo(() => {
    const first = new Date(cursorYear, cursorMonth, 1);
    const offset = (first.getDay() - firstDay + 7) % 7;
    const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate();
    const out: { iso: string; day: number; lunar: string; inMonth: boolean }[] =
      [];
    for (let i = offset - 1; i >= 0; i--) {
      const d = new Date(cursorYear, cursorMonth, -i);
      out.push({
        iso: dateToISO(d),
        day: d.getDate(),
        lunar: getLunarDayLabel(d),
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(cursorYear, cursorMonth, d);
      out.push({
        iso: dateToISO(dateObj),
        day: d,
        lunar: getLunarDayLabel(dateObj),
        inMonth: true,
      });
    }
    while (out.length < 42) {
      const idx = out.length - offset - daysInMonth + 1;
      const d = new Date(cursorYear, cursorMonth + 1, idx);
      out.push({
        iso: dateToISO(d),
        day: d.getDate(),
        lunar: getLunarDayLabel(d),
        inMonth: false,
      });
    }
    return out;
  }, [cursorYear, cursorMonth, firstDay]);

  const shiftMonth = (delta: number) => {
    const next = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(next.getFullYear());
    setCursorMonth(next.getMonth());
  };

  const todayDate = isoToDate(today);
  const tomorrowISO = addDaysISO(today, 1);
  const tomorrowDate = isoToDate(tomorrowISO);
  const nextMonISO = nextMondayISO(today);
  const nextMonDate = isoToDate(nextMonISO);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: palette.card,
              paddingBottom: Math.max(insets.bottom, 22),
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: palette.border }]} />

          {mode === "presets" ? (
            <>
              <View style={styles.headerRow}>
                {value ? (
                  <Pressable
                    style={styles.headerLeft}
                    onPress={() => {
                      onConfirm(undefined, undefined);
                      onClose();
                    }}
                    hitSlop={10}
                  >
                    <Text style={{ color: palette.danger, fontSize: 15.5 }}>
                      清除
                    </Text>
                  </Pressable>
                ) : (
                  <View style={styles.headerLeft} />
                )}
                <Text style={[styles.headerTitle, { color: palette.text }]}>
                  截止日期
                </Text>
                <Pressable
                  style={styles.headerRight}
                  onPress={onClose}
                  hitSlop={10}
                >
                  <Text
                    style={{
                      color: palette.accent,
                      fontSize: 16,
                      fontWeight: "600",
                    }}
                  >
                    完成
                  </Text>
                </Pressable>
              </View>

              <View style={styles.listBody}>
                <Pressable
                  style={({ pressed }) => [
                    styles.presetRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => {
                    onConfirm(today, selectedTime);
                    onClose();
                  }}
                >
                  <CalendarIcon size={20} color={palette.textSecondary} />
                  <Text style={[styles.presetLabel, { color: palette.text }]}>
                    今天
                  </Text>
                  <Text
                    style={[styles.presetHint, { color: palette.textSecondary }]}
                  >
                    {WEEK_SHORT[todayDate.getDay()]}
                  </Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.presetRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => {
                    onConfirm(tomorrowISO, selectedTime);
                    onClose();
                  }}
                >
                  <CalendarDays size={20} color={palette.textSecondary} />
                  <Text style={[styles.presetLabel, { color: palette.text }]}>
                    明天
                  </Text>
                  <Text
                    style={[styles.presetHint, { color: palette.textSecondary }]}
                  >
                    {WEEK_SHORT[tomorrowDate.getDay()]}
                  </Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.presetRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => {
                    onConfirm(nextMonISO, selectedTime);
                    onClose();
                  }}
                >
                  <CalendarRange size={20} color={palette.textSecondary} />
                  <Text style={[styles.presetLabel, { color: palette.text }]}>
                    下周
                  </Text>
                  <Text
                    style={[styles.presetHint, { color: palette.textSecondary }]}
                  >
                    {WEEK_SHORT[nextMonDate.getDay()]}
                  </Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.presetRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => setMode("calendar")}
                >
                  <CalendarIcon size={20} color={palette.textSecondary} />
                  <Text style={[styles.presetLabel, { color: palette.text }]}>
                    选择日期
                  </Text>
                  <ChevronRight size={19} color={palette.textMuted} />
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <View style={styles.headerRow}>
                <Pressable
                  style={styles.headerLeft}
                  onPress={() =>
                    initialMode === "calendar" ? onClose() : setMode("presets")
                  }
                  hitSlop={10}
                >
                  <ChevronLeft size={23} color={palette.accent} />
                </Pressable>

                <View style={styles.monthSwitch}>
                  <Pressable onPress={() => shiftMonth(-1)} hitSlop={8}>
                    <ChevronLeft size={18} color={palette.textSecondary} />
                  </Pressable>
                  <Text style={[styles.headerTitle, { color: palette.text }]}>
                    {cursorYear}年 {cursorMonth + 1}月
                  </Text>
                  <Pressable onPress={() => shiftMonth(1)} hitSlop={8}>
                    <ChevronRight size={18} color={palette.textSecondary} />
                  </Pressable>
                </View>

                <Pressable
                  style={styles.headerRight}
                  onPress={() => {
                    onConfirm(selectedDate ?? today, selectedTime);
                    onClose();
                  }}
                  hitSlop={10}
                >
                  <Text
                    style={{
                      color: palette.accent,
                      fontSize: 16,
                      fontWeight: "600",
                    }}
                  >
                    设置
                  </Text>
                </Pressable>
              </View>

              {/* 星期表头 */}
              <View
                style={[styles.gridRow, { borderBottomColor: palette.border }]}
              >
                {weekHeaders.map((w) => (
                  <Text
                    key={w}
                    style={[styles.weekCell, { color: palette.textSecondary }]}
                  >
                    {w}
                  </Text>
                ))}
              </View>

              {/* 6 行日历网格（公历 + 农历） */}
              <View style={styles.gridWrap}>
                {cells.map((cell) => {
                  const isSelected = selectedDate === cell.iso;
                  const isToday = cell.iso === today;
                  return (
                    <Pressable
                      key={cell.iso}
                      style={styles.dayCell}
                      onPress={() => {
                        setSelectedDate(cell.iso);
                        if (!cell.inMonth) {
                          const d = isoToDate(cell.iso);
                          setCursorYear(d.getFullYear());
                          setCursorMonth(d.getMonth());
                        }
                      }}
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
                            fontSize: 16,
                            fontWeight: isSelected || isToday ? "600" : "400",
                            color: isSelected
                              ? "#ffffff"
                              : !cell.inMonth
                                ? palette.textMuted
                                : isToday
                                  ? palette.accent
                                  : palette.text,
                          }}
                        >
                          {cell.day}
                        </Text>
                        {cell.lunar ? (
                          <Text
                            style={{
                              fontSize: 10,
                              marginTop: 1,
                              color: isSelected
                                ? "rgba(255,255,255,0.88)"
                                : !cell.inMonth
                                  ? palette.textMuted
                                  : palette.textSecondary,
                            }}
                          >
                            {cell.lunar}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {/* 可选截止时间 */}
              <View
                style={[styles.timeSection, { borderTopColor: palette.border }]}
              >
                <View style={styles.timeHeader}>
                  <Clock size={14} color={palette.textSecondary} />
                  <Text
                    style={[styles.timeLabel, { color: palette.textSecondary }]}
                  >
                    截止时间
                  </Text>
                  {selectedTime ? (
                    <Pressable
                      onPress={() => setSelectedTime(undefined)}
                      hitSlop={8}
                      style={styles.clearTimeBtn}
                    >
                      <X size={13} color={palette.textMuted} />
                      <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                        清除
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
                <View style={styles.timeRow}>
                  {QUICK_TIMES.map((t) => {
                    const active = selectedTime === t;
                    return (
                      <Pressable
                        key={t}
                        style={[
                          styles.timeChip,
                          {
                            backgroundColor: active
                              ? palette.accent
                              : palette.bgGrouped,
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
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  headerLeft: {
    width: 48,
    alignItems: "flex-start",
  },
  headerRight: {
    width: 48,
    alignItems: "flex-end",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  monthSwitch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  listBody: {
    paddingBottom: 6,
  },
  presetRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  presetLabel: {
    fontSize: 16.5,
    flex: 1,
  },
  presetHint: {
    fontSize: 14.5,
  },
  gridRow: {
    flexDirection: "row",
    paddingHorizontal: 8,
    paddingBottom: 8,
    marginBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  weekCell: {
    width: "14.285%",
    textAlign: "center",
    fontSize: 13.5,
    fontWeight: "500",
  },
  gridWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 8,
  },
  dayCell: {
    width: "14.285%",
    height: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  timeSection: {
    marginTop: 8,
    paddingTop: 12,
    paddingHorizontal: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  timeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  timeLabel: {
    fontSize: 13.5,
    fontWeight: "500",
    flex: 1,
  },
  clearTimeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  timeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  timeChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
});
