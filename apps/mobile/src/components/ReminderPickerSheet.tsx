import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Bell, Minus, Plus } from "lucide-react-native";
import { addDaysISO, dateToISO, isoToDate, todayISO } from "@macrohard-todo/core";
import { usePalette } from "../theme/colors";

interface ReminderPickerSheetProps {
  visible: boolean;
  value?: number;
  onClose: () => void;
  onConfirm: (reminderAt: number | undefined) => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function nextMondayISO(fromISO: string): string {
  const d = isoToDate(fromISO);
  const diff = (8 - d.getDay()) % 7 || 7;
  return addDaysISO(fromISO, diff);
}

export function ReminderPickerSheet({
  visible,
  value,
  onClose,
  onConfirm,
}: ReminderPickerSheetProps) {
  const palette = usePalette();
  const today = todayISO();

  const [dateISO, setDateISO] = useState(today);
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const base = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000);
    setDateISO(dateToISO(base));
    setHour(base.getHours());
    setMinute(Math.floor(base.getMinutes() / 5) * 5);
  }, [visible, value]);

  const commitCustom = () => {
    const d = isoToDate(dateISO);
    d.setHours(hour, minute, 0, 0);
    onConfirm(d.getTime());
    onClose();
  };

  const pickPreset = (ts: number) => {
    onConfirm(ts);
    onClose();
  };

  const in1h = Date.now() + 60 * 60 * 1000;
  const tonight = (() => {
    const d = new Date();
    d.setHours(19, 0, 0, 0);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    return d.getTime();
  })();
  const tomorrow9 = (() => {
    const d = isoToDate(addDaysISO(today, 1));
    d.setHours(9, 0, 0, 0);
    return d.getTime();
  })();
  const nextMon9 = (() => {
    const d = isoToDate(nextMondayISO(today));
    d.setHours(9, 0, 0, 0);
    return d.getTime();
  })();

  const stepHour = (delta: number) => setHour((h) => (h + delta + 24) % 24);
  const stepMinute = (delta: number) => setMinute((m) => (m + delta + 60) % 60);
  const stepDay = (delta: number) => setDateISO((iso) => addDaysISO(iso, delta));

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
              提醒我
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
                  <Text style={{ color: palette.danger, fontSize: 15 }}>清除</Text>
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
          <View style={styles.presetGrid}>
            {[
              { label: "1 小时后", ts: in1h },
              { label: "今晚 19:00", ts: tonight },
              { label: "明天 09:00", ts: tomorrow9 },
              { label: "下周一 09:00", ts: nextMon9 },
            ].map((item) => (
              <Pressable
                key={item.label}
                style={[styles.presetBtn, { backgroundColor: palette.bgGrouped }]}
                onPress={() => pickPreset(item.ts)}
              >
                <Bell size={14} color={palette.accent} />
                <Text style={[styles.presetText, { color: palette.text }]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* 自选日期与时间步进 */}
          <Text style={[styles.subLabel, { color: palette.textSecondary }]}>
            自定义提醒时间
          </Text>

          <View style={[styles.stepperCard, { backgroundColor: palette.bgGrouped }]}>
            <View style={styles.stepperRow}>
              <Text style={[styles.rowTitle, { color: palette.textSecondary }]}>
                日期
              </Text>
              <View style={styles.stepperControls}>
                <Pressable
                  style={[styles.stepBtn, { backgroundColor: palette.card }]}
                  onPress={() => stepDay(-1)}
                >
                  <Minus size={16} color={palette.text} />
                </Pressable>
                <Text style={[styles.stepValue, { color: palette.text }]}>
                  {dateISO}
                </Text>
                <Pressable
                  style={[styles.stepBtn, { backgroundColor: palette.card }]}
                  onPress={() => stepDay(1)}
                >
                  <Plus size={16} color={palette.text} />
                </Pressable>
              </View>
            </View>

            <View style={styles.stepperRow}>
              <Text style={[styles.rowTitle, { color: palette.textSecondary }]}>
                小时
              </Text>
              <View style={styles.stepperControls}>
                <Pressable
                  style={[styles.stepBtn, { backgroundColor: palette.card }]}
                  onPress={() => stepHour(-1)}
                >
                  <Minus size={16} color={palette.text} />
                </Pressable>
                <Text style={[styles.stepValue, { color: palette.text }]}>
                  {pad2(hour)} 时
                </Text>
                <Pressable
                  style={[styles.stepBtn, { backgroundColor: palette.card }]}
                  onPress={() => stepHour(1)}
                >
                  <Plus size={16} color={palette.text} />
                </Pressable>
              </View>
            </View>

            <View style={styles.stepperRow}>
              <Text style={[styles.rowTitle, { color: palette.textSecondary }]}>
                分钟
              </Text>
              <View style={styles.stepperControls}>
                <Pressable
                  style={[styles.stepBtn, { backgroundColor: palette.card }]}
                  onPress={() => stepMinute(-5)}
                >
                  <Minus size={16} color={palette.text} />
                </Pressable>
                <Text style={[styles.stepValue, { color: palette.text }]}>
                  {pad2(minute)} 分
                </Text>
                <Pressable
                  style={[styles.stepBtn, { backgroundColor: palette.card }]}
                  onPress={() => stepMinute(5)}
                >
                  <Plus size={16} color={palette.text} />
                </Pressable>
              </View>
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
  presetGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  presetBtn: {
    width: "48.5%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
  },
  presetText: {
    fontSize: 14,
    fontWeight: "500",
  },
  subLabel: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },
  stepperCard: {
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: "500",
  },
  stepperControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  stepValue: {
    fontSize: 15,
    fontWeight: "600",
    minWidth: 96,
    textAlign: "center",
  },
});
