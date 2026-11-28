import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Check, Minus, Plus } from "lucide-react-native";
import {
  WEEKDAY_NAMES,
  type RecurrenceFreq,
  type RecurrenceRule,
} from "@macrohard-todo/core";
import { usePalette } from "../theme/colors";

interface RepeatPickerSheetProps {
  visible: boolean;
  value?: RecurrenceRule;
  onClose: () => void;
  onConfirm: (rule: RecurrenceRule | undefined) => void;
}

const FREQ_OPTIONS: { key: RecurrenceFreq; label: string }[] = [
  { key: "daily", label: "天" },
  { key: "weekly", label: "周" },
  { key: "monthly", label: "月" },
  { key: "yearly", label: "年" },
];

const PRESETS: { label: string; rule: RecurrenceRule }[] = [
  { label: "每天", rule: { freq: "daily", interval: 1 } },
  {
    label: "工作日",
    rule: { freq: "weekly", interval: 1, byWeekday: [1, 2, 3, 4, 5] },
  },
  { label: "每周", rule: { freq: "weekly", interval: 1 } },
  { label: "每月", rule: { freq: "monthly", interval: 1 } },
  { label: "每年", rule: { freq: "yearly", interval: 1 } },
];

export function RepeatPickerSheet({
  visible,
  value,
  onClose,
  onConfirm,
}: RepeatPickerSheetProps) {
  const palette = usePalette();
  const [freq, setFreq] = useState<RecurrenceFreq>("daily");
  const [interval, setInterval] = useState(1);
  const [weekdays, setWeekdays] = useState<number[]>([]);

  useEffect(() => {
    if (!visible) return;
    setFreq(value?.freq ?? "daily");
    setInterval(Math.max(1, value?.interval ?? 1));
    setWeekdays(value?.byWeekday ?? []);
  }, [visible, value]);

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort((a, b) => a - b),
    );
  };

  const commitCustom = () => {
    const next: RecurrenceRule = {
      freq,
      interval: Math.max(1, interval),
      ...(freq === "weekly" && weekdays.length > 0 ? { byWeekday: weekdays } : {}),
    };
    onConfirm(next);
    onClose();
  };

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
              重复规则
            </Text>
            <View style={styles.headerRight}>
              {value ? (
                <Pressable
                  onPress={() => {
                    onConfirm(undefined);
                    onClose();
                  }}
                  hitSlop={10}
                >
                  <Text style={{ color: palette.danger, fontSize: 15 }}>不重复</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={commitCustom} hitSlop={10}>
                <Text style={{ color: palette.accent, fontSize: 15, fontWeight: "600" }}>
                  保存
                </Text>
              </Pressable>
            </View>
          </View>

          {/* 快捷预设 */}
          <View style={styles.presetRow}>
            {PRESETS.map((p) => {
              const selected =
                value?.freq === p.rule.freq &&
                (value.interval ?? 1) === p.rule.interval &&
                JSON.stringify(value.byWeekday ?? []) ===
                  JSON.stringify(p.rule.byWeekday ?? []);
              return (
                <Pressable
                  key={p.label}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: selected
                        ? palette.accent
                        : palette.bgGrouped,
                    },
                  ]}
                  onPress={() => {
                    onConfirm(p.rule);
                    onClose();
                  }}
                >
                  {selected ? <Check size={13} color="#ffffff" strokeWidth={3} /> : null}
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "500",
                      color: selected ? "#ffffff" : palette.text,
                    }}
                  >
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* 自定义间隔与单位 */}
          <Text style={[styles.subLabel, { color: palette.textSecondary }]}>
            自定义周期
          </Text>
          <View style={[styles.customBox, { backgroundColor: palette.bgGrouped }]}>
            <View style={styles.intervalRow}>
              <Text style={{ color: palette.text, fontSize: 15 }}>每</Text>
              <View style={styles.stepper}>
                <Pressable
                  style={[styles.stepBtn, { backgroundColor: palette.card }]}
                  onPress={() => setInterval((n) => Math.max(1, n - 1))}
                >
                  <Minus size={15} color={palette.text} />
                </Pressable>
                <Text style={[styles.intervalNum, { color: palette.text }]}>
                  {interval}
                </Text>
                <Pressable
                  style={[styles.stepBtn, { backgroundColor: palette.card }]}
                  onPress={() => setInterval((n) => Math.min(99, n + 1))}
                >
                  <Plus size={15} color={palette.text} />
                </Pressable>
              </View>
              <View style={styles.freqGroup}>
                {FREQ_OPTIONS.map((opt) => {
                  const active = freq === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      style={[
                        styles.freqBtn,
                        {
                          backgroundColor: active ? palette.accent : palette.card,
                        },
                      ]}
                      onPress={() => setFreq(opt.key)}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "600",
                          color: active ? "#ffffff" : palette.text,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {freq === "weekly" ? (
              <View style={styles.weekdayRow}>
                {[1, 2, 3, 4, 5, 6, 0].map((day) => {
                  const active = weekdays.includes(day);
                  return (
                    <Pressable
                      key={day}
                      style={[
                        styles.weekdayPill,
                        {
                          backgroundColor: active ? palette.accent : palette.card,
                        },
                      ]}
                      onPress={() => toggleWeekday(day)}
                    >
                      <Text
                        style={{
                          fontSize: 13.5,
                          fontWeight: "600",
                          color: active ? "#ffffff" : palette.text,
                        }}
                      >
                        {WEEKDAY_NAMES[day]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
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
    paddingBottom: 32,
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
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
  },
  subLabel: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },
  customBox: {
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  intervalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  intervalNum: {
    fontSize: 16,
    fontWeight: "600",
    minWidth: 24,
    textAlign: "center",
  },
  freqGroup: {
    flexDirection: "row",
    gap: 6,
  },
  freqBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
  },
  weekdayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  weekdayPill: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
});
