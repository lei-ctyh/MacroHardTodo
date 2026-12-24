import { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  hexToHsv,
  hexToRgb,
  hsvToHex,
  normalizeHexColor,
  rgbToHex,
  rgbToHsv,
  type HsvColor,
} from "@macrohard-todo/core";
import { usePalette } from "../theme/colors";
import { AppTextInput } from "./AppTextInput";

const HUE_STOPS: [string, string, ...string[]] = [
  "#ff0000",
  "#ffff00",
  "#00ff00",
  "#00ffff",
  "#0000ff",
  "#ff00ff",
  "#ff0000",
];

interface MobileColorPickerProps {
  value: string;
  error?: string | null;
  onChange: (rawHex: string) => void;
  onDragChange?: (dragging: boolean) => void;
}

export function MobileColorPicker({
  value,
  error,
  onChange,
  onDragChange,
}: MobileColorPickerProps) {
  const palette = usePalette();
  const normalizedInitial = normalizeHexColor(value) ?? "#2564cf";
  const initialRgb = hexToRgb(normalizedInitial) ?? { r: 37, g: 100, b: 207 };
  const initialHsv = hexToHsv(normalizedInitial) ?? { h: 218, s: 0.82, v: 0.81 };

  const [hsv, setHsv] = useState<HsvColor>(initialHsv);
  const [rgbDraft, setRgbDraft] = useState({
    r: String(initialRgb.r),
    g: String(initialRgb.g),
    b: String(initialRgb.b),
  });
  const [svSize, setSvSize] = useState({ width: 0, height: 0 });
  const [hueWidth, setHueWidth] = useState(0);
  const lastEmittedRef = useRef<string>(value);

  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    const normalized = normalizeHexColor(value);
    if (!normalized) return;
    const rgb = hexToRgb(normalized);
    if (!rgb) return;
    setRgbDraft({
      r: String(rgb.r),
      g: String(rgb.g),
      b: String(rgb.b),
    });
    const nextHsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    setHsv((prev) => ({
      h: nextHsv.s === 0 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
  }, [value]);

  const emitHex = (nextHex: string) => {
    lastEmittedRef.current = nextHex;
    onChange(nextHex);
  };

  const syncFromHsv = (next: HsvColor) => {
    setHsv(next);
    const hex = hsvToHex(next.h, next.s, next.v);
    const rgb = hexToRgb(hex) ?? { r: 0, g: 0, b: 0 };
    setRgbDraft({
      r: String(rgb.r),
      g: String(rgb.g),
      b: String(rgb.b),
    });
    emitHex(hex);
  };

  const handleSvTouch = (event: GestureResponderEvent) => {
    if (svSize.width <= 0 || svSize.height <= 0) return;
    const { locationX, locationY } = event.nativeEvent;
    const s = Math.min(1, Math.max(0, locationX / svSize.width));
    const v = Math.min(1, Math.max(0, 1 - locationY / svSize.height));
    syncFromHsv({ h: hsv.h, s, v });
  };

  const handleHueTouch = (event: GestureResponderEvent) => {
    if (hueWidth <= 0) return;
    const { locationX } = event.nativeEvent;
    const ratio = Math.min(1, Math.max(0, locationX / hueWidth));
    syncFromHsv({ h: ratio * 359, s: hsv.s, v: hsv.v });
  };

  const handleHexChange = (raw: string) => {
    emitHex(raw);
    const normalized = normalizeHexColor(raw);
    if (!normalized) return;
    const rgb = hexToRgb(normalized);
    if (!rgb) return;
    setRgbDraft({
      r: String(rgb.r),
      g: String(rgb.g),
      b: String(rgb.b),
    });
    const nextHsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    setHsv((prev) => ({
      h: nextHsv.s === 0 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
  };

  const handleRgbChange = (channel: "r" | "g" | "b", raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, "").slice(0, 3);
    const nextDraft = { ...rgbDraft, [channel]: cleaned };
    setRgbDraft(nextDraft);
    const r = Math.min(255, Number.parseInt(nextDraft.r || "0", 10) || 0);
    const g = Math.min(255, Number.parseInt(nextDraft.g || "0", 10) || 0);
    const b = Math.min(255, Number.parseInt(nextDraft.b || "0", 10) || 0);
    const nextHex = rgbToHex(r, g, b);
    emitHex(nextHex);
    const nextHsv = rgbToHsv(r, g, b);
    setHsv((prev) => ({
      h: nextHsv.s === 0 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
  };

  const handleSvLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSvSize({ width, height });
  };

  const handleHueLayout = (event: LayoutChangeEvent) => {
    setHueWidth(event.nativeEvent.layout.width);
  };

  const previewHex =
    normalizeHexColor(value) ?? hsvToHex(hsv.h, hsv.s, hsv.v);
  const pureHueHex = hsvToHex(hsv.h, 1, 1);
  const svThumbLeft = svSize.width > 0 ? hsv.s * svSize.width - 10 : 0;
  const svThumbTop = svSize.height > 0 ? (1 - hsv.v) * svSize.height - 10 : 0;
  const hueThumbLeft =
    hueWidth > 0 ? (hsv.h / 359) * hueWidth - 10 : 0;

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.svPad,
          { backgroundColor: pureHueHex, borderColor: palette.border },
        ]}
        onLayout={handleSvLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => {
          onDragChange?.(true);
          handleSvTouch(e);
        }}
        onResponderMove={handleSvTouch}
        onResponderRelease={() => onDragChange?.(false)}
        onResponderTerminate={() => onDragChange?.(false)}
      >
        <LinearGradient
          colors={["#ffffff", "rgba(255,255,255,0)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <LinearGradient
          colors={["rgba(0,0,0,0)", "#000000"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        {svSize.width > 0 ? (
          <View
            pointerEvents="none"
            style={[
              styles.thumb,
              {
                left: svThumbLeft,
                top: svThumbTop,
                backgroundColor: previewHex,
              },
            ]}
          />
        ) : null}
      </View>

      <View
        style={styles.hueWrap}
        onLayout={handleHueLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => {
          onDragChange?.(true);
          handleHueTouch(e);
        }}
        onResponderMove={handleHueTouch}
        onResponderRelease={() => onDragChange?.(false)}
        onResponderTerminate={() => onDragChange?.(false)}
      >
        <LinearGradient
          colors={HUE_STOPS}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.hueBar, { borderColor: palette.border }]}
          pointerEvents="none"
        />
        {hueWidth > 0 ? (
          <View
            pointerEvents="none"
            style={[
              styles.thumb,
              styles.hueThumb,
              {
                left: hueThumbLeft,
                backgroundColor: pureHueHex,
              },
            ]}
          />
        ) : null}
      </View>

      <View style={styles.hexRow}>
        <View
          style={[
            styles.previewChip,
            { backgroundColor: previewHex, borderColor: palette.border },
          ]}
        />
        <AppTextInput
          style={[
            styles.input,
            styles.hexInput,
            {
              backgroundColor: palette.bgGrouped,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
          value={value}
          onChangeText={handleHexChange}
          placeholder="#2564cf"
          placeholderTextColor={palette.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={7}
          accessibilityLabel="Hex"
        />
      </View>

      <View style={styles.rgbRow}>
        {(["r", "g", "b"] as const).map((channel) => (
          <View key={channel} style={styles.rgbCol}>
            <Text style={[styles.rgbLabel, { color: palette.textSecondary }]}>
              {channel.toUpperCase()}
            </Text>
            <AppTextInput
              style={[
                styles.input,
                {
                  backgroundColor: palette.bgGrouped,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              value={rgbDraft[channel]}
              onChangeText={(raw) => handleRgbChange(channel, raw)}
              onBlur={() => {
                const clamped = Math.min(
                  255,
                  Math.max(
                    0,
                    Number.parseInt(rgbDraft[channel] || "0", 10) || 0,
                  ),
                );
                handleRgbChange(channel, String(clamped));
              }}
              keyboardType="number-pad"
              maxLength={3}
              accessibilityLabel={channel.toUpperCase()}
            />
          </View>
        ))}
      </View>

      {error ? (
        <Text style={[styles.errorText, { color: palette.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 14,
  },
  svPad: {
    height: 156,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    position: "relative",
  },
  hueWrap: {
    height: 24,
    justifyContent: "center",
    position: "relative",
  },
  hueBar: {
    height: 14,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
  },
  thumb: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2.5,
    borderColor: "#ffffff",
    shadowColor: "#000000",
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  hueThumb: {
    top: 2,
  },
  hexRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  previewChip: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
  },
  input: {
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  hexInput: {
    flex: 1,
  },
  rgbRow: {
    flexDirection: "row",
    gap: 10,
  },
  rgbCol: {
    flex: 1,
    gap: 6,
  },
  rgbLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  errorText: {
    fontSize: 12.5,
  },
});
