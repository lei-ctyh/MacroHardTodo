import { useEffect, useRef, useState } from "react";
import {
  autoUpdate,
  flip,
  offset,
  safePolygon,
  shift,
  useClick,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
} from "@floating-ui/react";
import {
  DEFAULT_LIST_ID,
  THEME_COLORS,
  displayListName,
  getSortOptions,
  isCustomThemeColor,
  normalizeHexColor,
  themeColorName,
  themePresetName,
  type ListTheme,
  type SortKey,
  type TaskList,
  type View,
} from "@macrohard-todo/core";
import {
  THEME_PRESETS,
  presetUrl,
  smartTheme,
  smartThemeKey,
  themeFallback,
} from "../../theme/themes";
import { useI18n } from "../../hooks/useI18n";
import { useStore } from "../../store/useStore";
import type { ThemeCustomizeTab } from "../dialogs/ThemeCustomizeDialog";
import {
  CalendarIcon,
  CalendarPlusIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  EditIcon,
  GripVerticalIcon,
  PlusIcon,
  SortIcon,
  StarOutlineIcon,
  TrashIcon,
} from "../ui/icons";

const SORT_ICONS = {
  importance: StarOutlineIcon,
  due: CalendarIcon,
  added: CalendarPlusIcon,
  alpha: SortIcon,
  manual: GripVerticalIcon,
} as const;

export function ViewMenu({
  view,
  list,
  sort,
  canDelete,
  fixed = false,
  bgUrl,
  onSort,
  onOpenCustomize,
  onRename,
  onDelete,
  onClose,
}: {
  view: View;
  list?: TaskList;
  sort: SortKey;
  canDelete: boolean;
  fixed?: boolean;
  bgUrl?: string;
  onSort: (sort: SortKey) => void;
  onOpenCustomize: (tab?: ThemeCustomizeTab) => void;
  onRename: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { locale, t } = useI18n();
  const db = useStore((s) => s.db);
  const setListTheme = useStore((s) => s.setListTheme);
  const setShared = useStore((s) => s.setShared);
  const [sortOpen, setSortOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const {
    refs: submenuRefs,
    floatingStyles,
    context,
  } = useFloating({
    open: sortOpen,
    onOpenChange: setSortOpen,
    placement: "left-start",
    middleware: [
      offset(12),
      flip({ padding: 8, fallbackPlacements: ["right-start"] }),
      shift({ padding: 8 }),
    ],
    whileElementsMounted: autoUpdate,
  });
  const hover = useHover(context, { handleClose: safePolygon() });
  const click = useClick(context);
  const focus = useFocus(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    click,
    focus,
  ]);

  const isList = view.type === "list";
  const showListActions = isList && !fixed;
  const fixedIcon =
    view.type === "smart" || (isList && list?.id === DEFAULT_LIST_ID);
  const theme = isList ? list?.theme : smartTheme(db, view.id);
  const activeCustomHex = isCustomThemeColor(theme?.color)
    ? normalizeHexColor(theme?.color?.match(/#[0-9a-fA-F]{6}/)?.[0] ?? "")
    : undefined;

  const applyTheme = (next: ListTheme | undefined) => {
    const normalized =
      next && fixedIcon ? { ...next, emoji: undefined } : next;
    const cleaned =
      normalized &&
      (normalized.preset ||
        normalized.image ||
        normalized.emoji ||
        normalized.color ||
        normalized.accent)
        ? normalized
        : undefined;
    if (isList && list) setListTheme(list.id, cleaned);
    else if (view.type === "smart") {
      setShared(smartThemeKey(view.id), cleaned ?? null);
    }
  };

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const sortOptions = getSortOptions(locale);

  return (
    <div
      className="main-menu"
      ref={ref}
      role="menu"
      aria-label={
        list
          ? t("list.menuAria", { name: displayListName(list, locale) })
          : t("desktop.viewMenuAria")
      }
    >
      <div className="menu main-menu-panel">
        <button
          ref={submenuRefs.setReference}
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={sortOpen}
          {...getReferenceProps()}
        >
          <SortIcon /> {t("sort.by")}
          <span className="menu-caret">
            {sortOpen ? <ChevronDownIcon /> : <ChevronRightIcon />}
          </span>
        </button>

        <div className="sep" />

        <div className="menu-theme-section">
          <div className="menu-section-title">{t("theme.mode")}</div>
          <div className="theme-grid menu-theme-grid">
            <button
              type="button"
              className={`theme-tile none ${
                !theme?.preset && !theme?.image && !theme?.color
                  ? "active"
                  : ""
              }`}
              onClick={() =>
                applyTheme({
                  ...theme,
                  preset: undefined,
                  image: undefined,
                  color: undefined,
                })
              }
            >
              {t("common.none")}
            </button>
            {THEME_COLORS.map((color) => {
              const colorLabel = themeColorName(color, locale);
              return (
                <button
                  key={color.value}
                  type="button"
                  className={`theme-tile ${
                    theme?.color === color.value ? "active" : ""
                  }`}
                  style={{ background: color.value }}
                  title={colorLabel}
                  aria-label={t("theme.gradientAria", { name: colorLabel })}
                  onClick={() =>
                    applyTheme({
                      ...theme,
                      color: color.value,
                      preset: undefined,
                      image: undefined,
                    })
                  }
                />
              );
            })}
            {THEME_PRESETS.map((preset) => {
              const presetLabel = themePresetName(preset, locale);
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`theme-tile ${
                    theme?.preset === preset.id ? "active" : ""
                  }`}
                  style={{ backgroundImage: `url("${presetUrl(preset.id)}")` }}
                  title={presetLabel}
                  aria-label={presetLabel}
                  onClick={() =>
                    applyTheme({
                      ...theme,
                      preset: preset.id,
                      image: undefined,
                      color: undefined,
                    })
                  }
                />
              );
            })}
            {activeCustomHex ? (
              <div className="theme-tile-wrap">
                <button
                  type="button"
                  className="theme-tile active"
                  style={{ background: activeCustomHex }}
                  title={`${t("theme.customColor")} ${activeCustomHex.toUpperCase()}`}
                  aria-label={t("theme.customColor")}
                  onClick={() => onOpenCustomize("color")}
                />
                <button
                  type="button"
                  className="theme-tile-delete"
                  title={t("theme.deleteBackground")}
                  aria-label={t("theme.deleteBackground")}
                  onClick={(event) => {
                    event.stopPropagation();
                    applyTheme({
                      ...theme,
                      preset: undefined,
                      image: undefined,
                      color: undefined,
                    });
                  }}
                >
                  <CloseIcon />
                </button>
              </div>
            ) : null}
            {theme?.image ? (
              <div className="theme-tile-wrap">
                <button
                  type="button"
                  className="theme-tile active"
                  style={{
                    background: bgUrl
                      ? `url("${bgUrl}") center/cover`
                      : themeFallback(theme),
                  }}
                  title={theme.image.name}
                  aria-label={theme.image.name}
                  onClick={() => onOpenCustomize("image")}
                />
                <button
                  type="button"
                  className="theme-tile-delete"
                  title={t("theme.deleteBackground")}
                  aria-label={t("theme.deleteBackground")}
                  onClick={(event) => {
                    event.stopPropagation();
                    applyTheme({
                      ...theme,
                      preset: undefined,
                      image: undefined,
                      color: undefined,
                    });
                  }}
                >
                  <CloseIcon />
                </button>
              </div>
            ) : null}
            <button
              type="button"
              className="theme-tile add"
              title={t("theme.customizeTileTitle")}
              aria-label={t("theme.customizeTitle")}
              onClick={() => onOpenCustomize("color")}
            >
              <PlusIcon />
            </button>
          </div>
        </div>

        {showListActions ? (
          <>
            <div className="sep" />
            <button type="button" role="menuitem" onClick={onRename}>
              <EditIcon /> {t("common.rename")}
            </button>
            <button
              type="button"
              role="menuitem"
              className="danger"
              disabled={!canDelete}
              onClick={onDelete}
            >
              <TrashIcon /> {t("list.delete")}
            </button>
          </>
        ) : null}
      </div>

      {sortOpen ? (
        <div
          ref={submenuRefs.setFloating}
          style={floatingStyles}
          className="menu sort-flyout"
          role="menu"
          aria-label={t("sort.by")}
          {...getFloatingProps()}
        >
          <div className="sort-flyout-inner">
            {sortOptions.map((option) => {
              const Icon = SORT_ICONS[option.key];
              const active = sort === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  className={active ? "active" : ""}
                  onClick={() => onSort(option.key)}
                >
                  <Icon />
                  <span>{option.label}</span>
                  {active ? <CheckIcon className="sort-check" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
