import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useDroppable } from "@dnd-kit/core";
import type { TaskGroup } from "@macrohard-todo/core";
import { useI18n } from "../lib/useI18n";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  EditIcon,
  GroupIcon,
  PlusIcon,
  TrashIcon,
  UngroupIcon,
} from "./icons";

interface MenuPos {
  x: number;
  y: number;
}

export function GroupRow({
  group,
  collapsed,
  empty = false,
  dropTarget = false,
  autoRename = false,
  onToggle,
  onRename,
  onDelete,
  onAddList,
  onRenameHandled,
  children,
}: {
  group: TaskGroup;
  collapsed: boolean;
  empty?: boolean;
  dropTarget?: boolean;
  autoRename?: boolean;
  onToggle: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
  onAddList: () => void;
  onRenameHandled?: () => void;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const { setNodeRef } = useDroppable({ id: `group:${group.id}` });
  const [editing, setEditing] = useState(autoRename);
  const [draft, setDraft] = useState(group.name);
  const [menuPos, setMenuPos] = useState<MenuPos | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoRename) {
      setDraft(group.name);
      setEditing(true);
    }
    // 仅在进入自动重命名时执行，之后由用户输入控制
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRename]);

  useEffect(() => {
    if (!menuPos) return;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuPos(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuPos(null);
      } else if (event.key === "Delete" && empty) {
        setMenuPos(null);
        onDelete();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuPos, onDelete, empty]);

  const startRename = () => {
    setDraft(group.name);
    setEditing(true);
    setMenuPos(null);
  };

  const finishRename = (commit: boolean) => {
    setEditing(false);
    if (commit) {
      const value = draft.trim() || t("group.untitled");
      if (value !== group.name) onRename(value);
    }
    onRenameHandled?.();
  };

  const openGroupMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    const width = 210;
    const height = 150;
    setMenuPos({
      x: Math.min(event.clientX, window.innerWidth - width),
      y: Math.min(event.clientY, window.innerHeight - height),
    });
  };

  return (
    <div
      className={`group-section ${empty ? "group-section-empty" : ""} ${
        dropTarget ? "group-drop-target" : ""
      }`}
      ref={setNodeRef}
      onContextMenu={empty ? openGroupMenu : undefined}
    >
      <div
        className={`group-row ${
          !empty && dropTarget ? "group-drop-target" : ""
        }`}
        onClick={(e) => {
          if (editing) return;
          if (
            (e.target as HTMLElement).closest(
              ".group-caret, .group-name-input",
            )
          ) {
            return;
          }
          onToggle();
        }}
        onContextMenu={empty ? undefined : openGroupMenu}
      >
        <span className="group-icon">
          <GroupIcon strokeWidth={1.5} />
        </span>
        {editing ? (
          <input
            className="group-name-input"
            autoFocus
            value={draft}
            aria-label={t("group.nameLabel")}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => finishRename(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                finishRename(true);
              } else if (e.key === "Escape") {
                e.stopPropagation();
                finishRename(false);
              }
            }}
          />
        ) : (
          <span className="group-name" title={group.name}>
            {group.name}
          </span>
        )}
        <button
          className="group-caret"
          title={collapsed ? t("group.expand") : t("group.collapse")}
          aria-label={collapsed ? t("group.expand") : t("group.collapse")}
          aria-expanded={!collapsed}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
        >
          {collapsed ? (
            <ChevronDownIcon size={16} strokeWidth={1.5} />
          ) : (
            <ChevronUpIcon size={16} strokeWidth={1.5} />
          )}
        </button>
      </div>

      {menuPos
        ? createPortal(
            <div
              ref={menuRef}
              className="menu group-menu"
              role="menu"
              aria-label={t("list.menuAria", { name: group.name })}
              style={{ position: "fixed", left: menuPos.x, top: menuPos.y }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <button role="menuitem" onClick={startRename}>
                <EditIcon /> {t("group.rename")}
              </button>
              <button
                role="menuitem"
                onClick={() => {
                  setMenuPos(null);
                  onAddList();
                }}
              >
                <PlusIcon /> {t("list.new")}
              </button>
              <div className="sep" />
              {empty ? (
                <button
                  role="menuitem"
                  className="danger"
                  onClick={() => {
                    setMenuPos(null);
                    onDelete();
                  }}
                >
                  <TrashIcon /> {t("group.deleteEmpty")}
                  <span className="menu-hint">Delete</span>
                </button>
              ) : (
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuPos(null);
                    onDelete();
                  }}
                >
                  <UngroupIcon strokeWidth={1.5} /> {t("group.ungroupLists")}
                </button>
              )}
            </div>,
            document.body,
          )
        : null}

      {!collapsed ? (
        <div className="group-lists">
          {empty ? (
            <div className="group-empty" onClick={onToggle}>
              <span className="group-empty-line" />
              {t("group.emptyHint")}
            </div>
          ) : null}
          {children}
        </div>
      ) : null}
    </div>
  );
}
