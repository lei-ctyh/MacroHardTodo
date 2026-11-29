const LUNAR_DAYS = [
  "",
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十",
];

let lunarFormatter: Intl.DateTimeFormat | null | undefined;

export function getLunarDayLabel(d: Date): string {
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
