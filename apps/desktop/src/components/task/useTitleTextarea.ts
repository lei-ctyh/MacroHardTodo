import { useLayoutEffect, useRef } from "react";

export function isTitleCommit(event: Pick<KeyboardEvent, "key" | "shiftKey" | "isComposing" | "keyCode">) {
  return (
    event.key === "Enter" &&
    !event.shiftKey &&
    !event.isComposing &&
    event.keyCode !== 229
  );
}

function fitTitle(el: HTMLTextAreaElement) {
  // Collapsing a tall title for measurement can clamp the detail panel's scrollTop.
  const panel = el.closest(".detail-scroll");
  const top = panel?.scrollTop;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
  if (panel && top) panel.scrollTop = top;
}

export function useTitleTextarea(value: string | undefined) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const mounted = value !== undefined;

  useLayoutEffect(() => {
    if (ref.current) fitTitle(ref.current);
  }, [value]);

  // Dragging the sidebar or detail panel can reflow text without a value change.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let width = el.offsetWidth;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (width === el.offsetWidth) return;
      width = el.offsetWidth;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitTitle(el));
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [mounted]);

  return ref;
}
