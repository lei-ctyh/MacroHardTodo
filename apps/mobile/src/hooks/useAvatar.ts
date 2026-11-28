import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { resolveProfile } from "@macrohard-todo/core";
import {
  mobileAdapter,
  resolveAttachmentUri,
} from "../adapter/mobileAdapter";
import { useMobileStore } from "../store/useMobileStore";

export function useAvatar() {
  const db = useMobileStore((s) => s.db);
  const updateProfile = useMobileStore((s) => s.updateProfile);
  const ensureAttachment = useMobileStore((s) => s.ensureAttachment);
  const avatar = resolveProfile(db).avatar;
  const [avatarUri, setAvatarUri] = useState<string | undefined>();

  useEffect(() => {
    let alive = true;
    setAvatarUri(undefined);
    if (!avatar?.relPath) return;
    const relPath = avatar.relPath;
    void (async () => {
      try {
        const ok = await ensureAttachment(relPath);
        if (!ok || !alive) return;
        setAvatarUri(resolveAttachmentUri(relPath));
      } catch {
        /* 文件缺失时回退到默认应用图标 */
      }
    })();
    return () => {
      alive = false;
    };
  }, [avatar?.relPath, ensureAttachment]);

  const pickAvatar = useCallback(async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("需要相册权限", "请在系统设置中允许访问照片以更换头像");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      const info = await mobileAdapter.attachmentAdd(asset.uri);
      updateProfile({
        avatar: {
          relPath: info.relPath,
          mime: asset.mimeType || info.mime,
          name: asset.fileName || info.name,
          size: info.size,
        },
      });
    } catch {
      Alert.alert("更换头像失败", "无法读取所选图片，请重试");
    }
  }, [updateProfile]);

  const clearAvatar = useCallback(() => {
    updateProfile({ avatar: undefined });
  }, [updateProfile]);

  return {
    avatarUri,
    hasCustomAvatar: Boolean(avatar?.relPath),
    pickAvatar,
    clearAvatar,
  };
}
