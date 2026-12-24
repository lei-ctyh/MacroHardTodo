import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  hexToHsv,
  hexToRgb,
  hsvToHex,
  normalizeHexColor,
  rgbToHex,
  rgbToHsv,
  type HsvColor,
} from "@macrohard-todo/core";

export function FluentColorPicker({
  value,
  error,
  onChange,
  onSubmit,
}: {
  value: string;
  error?: string | null;
  onChange: (rawHex: string) => void;
  onSubmit?: () => void;
}) {
  const normalizedInitial = normalizeHexColor(value) ?? "#2564cf";
  const initialRgb = hexToRgb(normalizedInitial) ?? { r: 37, g: 100, b: 207 };
  const initialHsv = hexToHsv(normalizedInitial) ?? { h: 218, s: 0.82, v: 0.81 };

  const [hsv, setHsv] = useState<HsvColor>(initialHsv);
  const [rgbDraft, setRgbDraft] = useState({
    r: String(initialRgb.r),
    g: String(initialRgb.g),
    b: String(initialRgb.b),
  });

  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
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

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const rect = svRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    const s = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const v = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    syncFromHsv({ h: hsv.h, s, v });
  };

  const updateHueFromPointer = (clientX: number) => {
    const rect = hueRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const h = ratio * 359;
    syncFromHsv({ h, s: hsv.s, v: hsv.v });
  };

  const onSvPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    updateSvFromPointer(event.clientX, event.clientY);
  };

  const onSvPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    updateSvFromPointer(event.clientX, event.clientY);
  };

  const onHuePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    updateHueFromPointer(event.clientX);
  };

  const onHuePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    updateHueFromPointer(event.clientX);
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

  const previewHex =
    normalizeHexColor(value) ?? hsvToHex(hsv.h, hsv.s, hsv.v);
  const huePercent = (hsv.h / 359) * 100;

  return (
    <div className="color-picker-body">
      <div
        ref={svRef}
        className="color-sv-pad"
        style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
        onPointerDown={onSvPointerDown}
        onPointerMove={onSvPointerMove}
      >
        <div className="color-sv-white" />
        <div className="color-sv-black" />
        <div
          className="color-sv-thumb"
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            backgroundColor: previewHex,
          }}
        />
      </div>

      <div
        ref={hueRef}
        className="color-hue-bar"
        role="slider"
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={Math.round(hsv.h)}
        tabIndex={0}
        onPointerDown={onHuePointerDown}
        onPointerMove={onHuePointerMove}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            syncFromHsv({ h: (hsv.h + 354) % 360, s: hsv.s, v: hsv.v });
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            syncFromHsv({ h: (hsv.h + 6) % 360, s: hsv.s, v: hsv.v });
          }
        }}
      >
        <div
          className="color-hue-thumb"
          style={{
            left: `${huePercent}%`,
            backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
          }}
        />
      </div>

      <div className="color-picker-hex-row">
        <span
          className="color-preview-chip"
          style={{ backgroundColor: previewHex }}
          aria-hidden="true"
        />
        <input
          type="text"
          className="color-hex-input"
          aria-label="Hex"
          value={value}
          placeholder="#2564cf"
          maxLength={7}
          onChange={(event) => handleHexChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onSubmit?.();
            }
          }}
        />
      </div>

      <div className="color-rgb-grid">
        {(["r", "g", "b"] as const).map((channel) => (
          <label key={channel} className="color-rgb-field">
            <span>{channel.toUpperCase()}</span>
            <input
              type="text"
              inputMode="numeric"
              aria-label={channel.toUpperCase()}
              value={rgbDraft[channel]}
              onChange={(event) => handleRgbChange(channel, event.target.value)}
              onBlur={() => {
                const clamped = Math.min(
                  255,
                  Math.max(0, Number.parseInt(rgbDraft[channel] || "0", 10) || 0),
                );
                handleRgbChange(channel, String(clamped));
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onSubmit?.();
                }
              }}
            />
          </label>
        ))}
      </div>

      {error ? <div className="menu-theme-error">{error}</div> : null}
    </div>
  );
}
