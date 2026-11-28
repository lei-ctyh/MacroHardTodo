import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePalette } from "../theme/colors";

export interface ActionSheetItem {
  key: string;
  label: string;
  sublabel?: string;
  icon?: ReactNode;
  danger?: boolean;
  accent?: boolean;
  dividerBefore?: boolean;
  onPress: () => void;
}

interface ActionSheetProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  items: ActionSheetItem[];
  onClose: () => void;
}

/** 移动端统一自定义底部动作面板（替代 PC 右键菜单与系统 Alert 菜单） */
export function ActionSheet({
  visible,
  title,
  subtitle,
  items,
  onClose,
}: ActionSheetProps) {
  const insets = useSafeAreaInsets();
  const palette = usePalette();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: palette.card,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: palette.border }]} />

          {title ? (
            <View style={[styles.header, { borderBottomColor: palette.border }]}>
              <Text
                numberOfLines={2}
                style={[styles.title, { color: palette.text }]}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  numberOfLines={1}
                  style={[styles.subtitle, { color: palette.textSecondary }]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}

          <ScrollView
            style={styles.list}
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            {items.map((item, idx) => {
              const labelColor = item.danger
                ? palette.danger
                : item.accent
                  ? palette.accent
                  : palette.text;
              const showDivider = item.dividerBefore && idx > 0;
              return (
                <View key={item.key}>
                  {showDivider ? (
                    <View
                      style={[
                        styles.sectionDivider,
                        { backgroundColor: palette.bgGrouped },
                      ]}
                    />
                  ) : null}
                  <Pressable
                    style={({ pressed }) => [
                      styles.row,
                      idx > 0 &&
                        !showDivider && {
                          borderTopColor: palette.border,
                          borderTopWidth: StyleSheet.hairlineWidth,
                        },
                      pressed && {
                        backgroundColor: palette.bgGrouped,
                      },
                    ]}
                    onPress={() => {
                      onClose();
                      item.onPress();
                    }}
                  >
                    {item.icon ? <View style={styles.iconBox}>{item.icon}</View> : null}
                    <Text style={[styles.rowLabel, { color: labelColor }]}>
                      {item.label}
                    </Text>
                    {item.sublabel ? (
                      <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                        {item.sublabel}
                      </Text>
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>

          <Pressable
            style={[
              styles.cancelBtn,
              {
                backgroundColor: palette.bgGrouped,
              },
            ]}
            onPress={onClose}
          >
            <Text style={[styles.cancelText, { color: palette.textSecondary }]}>
              取消
            </Text>
          </Pressable>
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
    paddingTop: 10,
    maxHeight: "78%",
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 10,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 3,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
  },
  subtitle: {
    fontSize: 12.5,
  },
  list: {
    flexGrow: 0,
  },
  sectionDivider: {
    height: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 14,
  },
  iconBox: {
    width: 22,
    alignItems: "center",
  },
  rowLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: "400",
  },
  rowSub: {
    fontSize: 13.5,
  },
  cancelBtn: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  cancelText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
