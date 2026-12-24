import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import {
  DEFAULT_LIST_ID,
  isCustomThemeColor,
  normalizeHexColor,
  type ListTheme,
  type TaskList,
  type ThemeImage,
  type View,
} from "@macrohard-todo/core";
import { api } from "../../adapter/api";
import { useI18n } from "../../hooks/useI18n";
import { useStore } from "../../store/useStore";
import { smartTheme, smartThemeKey, themeFallback } from "../../theme/themes";
import { FluentColorPicker } from "../ui/FluentColorPicker";
import { ImageIcon, TrashIcon, UploadIcon } from "../ui/icons";
import { Modal } from "./Modal";

export type ThemeCustomizeTab = "color" | "image";

export function ThemeCustomizeDialog({
  view,
  list,
  bgUrl,
  initialTab = "color",
  onClose,
}: {
  view: View;
  list?: TaskList;
  bgUrl?: string;
  initialTab?: ThemeCustomizeTab;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const db = useStore((s) => s.db);
  const setListTheme = useStore((s) => s.setListTheme);
  const setShared = useStore((s) => s.setShared);

  const isList = view.type === "list";
  const fixedIcon =
    view.type === "smart" || (isList && list?.id === DEFAULT_LIST_ID);
  const theme = isList ? list?.theme : smartTheme(db, view.id);

  const [tab, setTab] = useState<ThemeCustomizeTab>(initialTab);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  /** undefined = 未修改当前背景图；null = 准备移除背景图；ThemeImage = 准备应用的新图 */
  const [stagedImage, setStagedImage] = useState<ThemeImage | null | undefined>(
    undefined,
  );
  const [stagedPreviewUrl, setStagedPreviewUrl] = useState<string | undefined>(
    undefined,
  );

  const activeCustomHex = isCustomThemeColor(theme?.color)
    ? normalizeHexColor(theme?.color?.match(/#[0-9a-fA-F]{6}/)?.[0] ?? "")
    : undefined;
  const seedHex =
    activeCustomHex ??
    theme?.color?.match(/#[0-9a-fA-F]{6}/g)?.slice(-1)[0] ??
    "#2564cf";
  const [colorDraft, setColorDraft] = useState(seedHex);
  const [colorError, setColorError] = useState<string | null>(null);

  useEffect(() => {
    setColorDraft(seedHex);
    setColorError(null);
  }, [seedHex]);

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

  const pickImage = async () => {
    setUploadError(null);
    setUploading(true);
    try {
      const path = await open({
        multiple: false,
        directory: false,
        filters: [
          {
            name: t("theme.imageFilter"),
            extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp"],
          },
        ],
      });
      if (typeof path !== "string") return;
      const info = await api.attachmentAdd(path);
      const nextImage: ThemeImage = {
        relPath: info.relPath,
        mime: info.mime,
        name: info.name,
        size: info.size,
      };
      let previewUrl: string | undefined;
      try {
        const base64 = await api.attachmentRead(info.relPath);
        previewUrl = `data:${info.mime || "image/png"};base64,${base64}`;
      } catch {
        previewUrl = undefined;
      }
      setStagedImage(nextImage);
      setStagedPreviewUrl(previewUrl);
      if (info.size > 12 * 1024 * 1024) {
        setUploadError(t("theme.largeImageWarn"));
      }
    } catch (err) {
      setUploadError(String(err));
    } finally {
      setUploading(false);
    }
  };

  const displayedImage = stagedImage === undefined ? theme?.image : stagedImage;
  const displayedPreviewUrl =
    stagedImage === undefined ? bgUrl : stagedPreviewUrl;

  const commit = () => {
    if (tab === "color") {
      const normalized = normalizeHexColor(colorDraft);
      if (!normalized) {
        setColorError(t("theme.customColorInvalid"));
        return;
      }
      applyTheme({
        ...theme,
        color: normalized,
        preset: undefined,
        image: undefined,
      });
      onClose();
      return;
    }

    if (stagedImage === null) {
      applyTheme({
        ...theme,
        preset: undefined,
        image: undefined,
        color: undefined,
      });
      onClose();
      return;
    }
    if (stagedImage) {
      applyTheme({
        ...theme,
        preset: undefined,
        color: undefined,
        image: stagedImage,
      });
      onClose();
      return;
    }
    if (theme?.image) {
      onClose();
    }
  };

  const applyDisabled =
    tab === "image" &&
    (uploading || (stagedImage === undefined && !theme?.image));

  return (
    <Modal
      narrow
      title={t("theme.customizeTitle")}
      onClose={onClose}
      footer={
        <>
          <span className="spacer" />
          <button type="button" className="btn" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={applyDisabled}
            onClick={commit}
          >
            {t("theme.customColorApply")}
          </button>
        </>
      }
    >
      <div
        className="segmented"
        role="tablist"
        aria-label={t("theme.customizeTitle")}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "color"}
          className={`segmented-item ${tab === "color" ? "active" : ""}`}
          onClick={() => setTab("color")}
        >
          {t("theme.customColor")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "image"}
          className={`segmented-item ${tab === "image" ? "active" : ""}`}
          onClick={() => setTab("image")}
        >
          {t("theme.customImage")}
        </button>
      </div>

      {tab === "color" ? (
        <div className="theme-dialog-panel" role="tabpanel">
          <FluentColorPicker
            value={colorDraft}
            error={colorError}
            onChange={(next) => {
              setColorDraft(next);
              setColorError(null);
            }}
            onSubmit={commit}
          />
        </div>
      ) : (
        <div className="theme-dialog-panel" role="tabpanel">
          {displayedImage ? (
            <div className="theme-image-card">
              <div
                className="theme-image-preview"
                style={{
                  background: displayedPreviewUrl
                    ? `url("${displayedPreviewUrl}") center/cover`
                    : themeFallback(theme),
                }}
              />
              <div className="theme-image-toolbar">
                <span className="theme-image-name" title={displayedImage.name}>
                  {displayedImage.name}
                </span>
                <div className="theme-image-actions">
                  <button
                    type="button"
                    className="btn small"
                    disabled={uploading}
                    onClick={() => void pickImage()}
                  >
                    <UploadIcon size={13} />
                    {t("theme.replaceImage")}
                  </button>
                  <button
                    type="button"
                    className="btn small danger"
                    disabled={uploading}
                    onClick={() => {
                      setStagedImage(null);
                      setStagedPreviewUrl(undefined);
                      setUploadError(null);
                    }}
                  >
                    <TrashIcon size={13} />
                    {t("theme.deleteBackground")}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="theme-image-drop"
              disabled={uploading}
              onClick={() => void pickImage()}
            >
              {uploading ? (
                <span className="spinner" />
              ) : (
                <ImageIcon size={24} strokeWidth={1.5} />
              )}
              <span>{t("theme.pickImage")}</span>
            </button>
          )}
          {uploadError ? (
            <div className="menu-theme-error">{uploadError}</div>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
