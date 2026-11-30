import Svg, { Path, Rect } from "react-native-svg";

/**
 * 分组图标：圆角方框 + 左侧竖线。
 * 与桌面端 `GroupIcon` 保持同一套几何（viewBox 24、stroke 1.8）。
 */
export function GroupIcon({
  size = 19,
  color,
}: {
  size?: number;
  color: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={3}
        y={4}
        width={18}
        height={16}
        rx={2}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8 9v6"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
