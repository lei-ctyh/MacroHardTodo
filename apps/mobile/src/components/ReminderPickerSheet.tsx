import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Calendar,
  CalendarClock,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Plus,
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

interface ReminderPickerSheetProps {
  visible: boolean;
  value?: number;
  weekStartsOn?: WeekStartsOnSetting;
  onClose: () => void;
  onConfirm: (reminderAt: number | undefined) => void;
}

const WEEK_SHORT = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function nextMondayISO(fromISO: string): string {
  const d = isoToDate(fromISO);
  const diff = (8 - d.getDay()) % 7 || 7;
  return addDaysISO(fromISO, diff);
}

/** 计算「今日晚些时候」整点时间（至少 1 小时后，若已超过 22:00 则不可用） */
function computeLaterToday(): Date | null {
  const now = new Date();
  const nextHour = now.getHours() + 3;
  if (nextHour > 23) return null;
  const target = new Date(now);
  target.setHours(nextHour, 0, 0, 0);
  if (target.getTime() <= now.getTime()) return null;
  return target;
}

export function ReminderPickerSheet({
  visible,
  value,
  weekStartsOn = 1,
  onClose,
  onConfirm,
}: ReminderPickerSheetProps) {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const today = todayISO();

  const [mode, setMode] = useState<"presets" | "custom">("presets");
  const [cursorYear, setCursorYear] = useState(new Date().getFullYear());
  const [cursorMonth, setCursorMonth] = useState(new Date().getMonth());
  const [dateISO, setDateISO] = useState(today);
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setMode("presets");
    const base = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000);
    setCursorYear(base.getFullYear());
    setCursorMonth(base.getMonth());
    setDateISO(dateToISO(base));
    setHour(base.getHours());
    setMinute(Math.floor(base.getMinutes() / 5) * 5);
  }, [visible, value]);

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
    const out: { iso: string; day: number; inMonth: boolean }[] = [];
    for (let i = offset - 1; i >= 0; i--) {
      const d = new Date(cursorYear, cursorMonth, -i);
      out.push({ iso: dateToISO(d), day: d.getDate(), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      out.push({
        iso: dateToISO(new Date(cursorYear, cursorMonth, d)),
        day: d,
        inMonth: true,
      });
    }
    while (out.length % 7 !== 0) {
      const idx = out.length - offset - daysInMonth + 1;
      const d = new Date(cursorYear, cursorMonth + 1, idx);
      out.push({ iso: dateToISO(d), day: d.getDate(), inMonth: false });
    }
    return out;
  }, [cursorYear, cursorMonth, firstDay]);

  const laterToday = useMemo(
    () => (visible ? computeLaterToday() : null),
    [visible],
  );
  const tomorrow = useMemo(() => {
    const d = isoToDate(addDaysISO(today, 1));
    d.setHours(9, 0, 0, 0);
    return d;
  }, [today]);
  const nextWeek = useMemo(() => {
    const d = isoToDate(nextMondayISO(today));
    d.setHours(9, 0, 0, 0);
    return d;
  }, [today]);

  const commitCustom = () => {
    const d = isoToDate(dateISO);
    d.setHours(hour, minute, 0, 0);
    onConfirm(d.getTime());
    onClose();
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(next.getFullYear());
    setCursorMonth(next.getMonth());
  };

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
                      onConfirm(undefined);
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
                  提醒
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
                  disabled={!laterToday}
                  style={({ pressed }) => [
                    styles.presetRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => {
                    if (!laterToday) return;
                    onConfirm(laterToday.getTime());
                    onClose();
                  }}
                >
                  <Clock
                    size={20}
                    color={laterToday ? palette.textSecondary : palette.textMuted}
                  />
                  <Text
                    style={[
                      styles.presetLabel,
                      {
                        color: laterToday ? palette.text : palette.textMuted,
                      },
                    ]}
                  >
                    今日晚些时候
                  </Text>
                  {laterToday ? (
                    <Text
                      style={[
                        styles.presetHint,
                        { color: palette.textSecondary },
                      ]}
                    >
                      {pad2(laterToday.getHours())}:00
                    </Text>
                  ) : null}
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.presetRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => {
                    onConfirm(tomorrow.getTime());
                    onClose();
                  }}
                >
                  <Calendar size={20} color={palette.textSecondary} />
                  <Text style={[styles.presetLabel, { color: palette.text }]}>
                    明天
                  </Text>
                  <Text
                    style={[styles.presetHint, { color: palette.textSecondary }]}
                  >
                    {WEEK_SHORT[tomorrow.getDay()]} 09:00
                  </Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.presetRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => {
                    onConfirm(nextWeek.getTime());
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
                    {WEEK_SHORT[nextWeek.getDay()]} 09:00
                  </Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.presetRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => setMode("custom")}
                >
                  <CalendarClock size={20} color={palette.textSecondary} />
                  <Text style={[styles.presetLabel, { color: palette.text }]}>
                    选择日期和时间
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
                  onPress={() => setMode("presets")}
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
                  onPress={commitCustom}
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

              {/* 星期头 */}
              <View style={styles.gridRow}>
                {weekHeaders.map((w) => (
                  <Text
                    key={w}
                    style={[styles.weekCell, { color: palette.textSecondary }]}
                  >
                    {w}
                  </Text>
                ))}
              </View>

              {/* 日期网格 */}
              <View style={styles.gridWrap}>
                {cells.map((cell) => {
                  const selected = dateISO === cell.iso;
                  const isToday = cell.iso === today;
                  return (
                    <Pressable
                      key={cell.iso}
                      style={styles.dayCell}
                      onPress={() => {
                        setDateISO(cell.iso);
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
                          selected && { backgroundColor: palette.accent },
                          !selected &&
                            isToday && {
                              borderWidth: 1.5,
                              borderColor: palette.accent,
                            },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: selected || isToday ? "600" : "400",
                            color: selected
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
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {/* 时间选择行 */}
              <View
                style={[styles.timeBar, { borderTopColor: palette.border }]}
              >
                <Text
                  style={[styles.timeLabel, { color: palette.textSecondary }]}
                >
                  提醒时间
                </Text>
                <View style={styles.timeStepper}>
                  <Pressable
                    style={[styles.stepBtn, { backgroundColor: palette.bgGrouped }]}
                    onPress={() => setHour((h) => (h + 23) % 24)}
                  >
                    <Minus size={15} color={palette.text} />
                  </Pressable>
                  <Text style={[styles.timeVal, { color: palette.text }]}>
                    {pad2(hour)}
                  </Text>
                  <Pressable
                    style={[styles.stepBtn, { backgroundColor: palette.bgGrouped }]}
                    onPress={() => setHour((h) => (h + 1) % 24)}
                  >
                    <Plus size={15} color={palette.text} />
                  </Pressable>
                  <Text style={[styles.colon, { color: palette.textSecondary }]}>
                    :
                  </Text>
                  <Pressable
                    style={[styles.stepBtn, { backgroundColor: palette.bgGrouped }]}
                    onPress={() => setMinute((m) => (m + 55) % 60)}
                  >
                    <Minus size={15} color={palette.text} />
                  </Pressable>
                  <Text style={[styles.timeVal, { color: palette.text }]}>
                    {pad2(minute)}
                  </Text>
                  <Pressable
                    style={[styles.stepBtn, { backgroundColor: palette.bgGrouped }]}
                    onPress={() => setMinute((m) => (m + 5) % 60)}
                  >
                    <Plus size={15} color={palette.text} />
                  </Pressable>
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
    paddingHorizontal: 10,
    marginBottom: 4,
  },
  weekCell: {
    width: "14.285%",
    textAlign: "center",
    fontSize: 13,
    fontWeight: "500",
  },
  gridWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 10,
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
  timeBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 14,
    marginTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  timeLabel: {
    fontSize: 15,
  },
  timeStepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  timeVal: {
    fontSize: 16,
    fontWeight: "600",
    minWidth: 26,
    textAlign: "center",
  },
  colon: {
    fontSize: 16,
    fontWeight: "600",
    marginHorizontal: 2,
  },
});
