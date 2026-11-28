import { useColorScheme } from "react-native";
import { useMobileStore } from "../store/useMobileStore";

export interface MobilePalette {
  dark: boolean;
  bg: string;
  bgGrouped: string;
  card: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  danger: string;
  swipeMyDay: string;
  swipeMove: string;
  swipeDelete: string;
  warnBg: string;
  warnText: string;
}

const LIGHT_PALETTE: MobilePalette = {
  dark: false,
  bg: "#ffffff",
  bgGrouped: "#f5f5f7",
  card: "#ffffff",
  border: "#e8e8ed",
  text: "#1c1c1e",
  textSecondary: "#636366",
  textMuted: "#8e8e93",
  accent: "#2564cf",
  danger: "#d13438",
  swipeMyDay: "#3b6cf6",
  swipeMove: "#f59e0b",
  swipeDelete: "#ef4444",
  warnBg: "#fef7d6",
  warnText: "#7a5b00",
};

const DARK_PALETTE: MobilePalette = {
  dark: true,
  bg: "#121212",
  bgGrouped: "#1c1c1e",
  card: "#252527",
  border: "#323236",
  text: "#f3f2f1",
  textSecondary: "#b0b0b5",
  textMuted: "#8e8e93",
  accent: "#5b93f0",
  danger: "#f26b6e",
  swipeMyDay: "#3b6cf6",
  swipeMove: "#e8920a",
  swipeDelete: "#e04848",
  warnBg: "#3b3216",
  warnText: "#f5d67b",
};

export function usePalette(): MobilePalette {
  const pref = useMobileStore((s) => s.db.settings.theme);
  const system = useColorScheme();
  const isDark = pref === "dark" || (pref === "system" && system === "dark");
  return isDark ? DARK_PALETTE : LIGHT_PALETTE;
}
