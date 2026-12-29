import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { View, type ViewStyle } from "react-native";

import { getStoryCover } from "@/lib/api.gen";
import { coverName } from "@/lib/app-data";
import { mediaUri, saveBase64 } from "@/lib/media";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

// Covers are fetched once and kept on the phone, so the shelf opens without waiting on the network again.
const pending = new Map<string, Promise<string | null>>();

function loadCover(id: string): Promise<string | null> {
  const kept = mediaUri(coverName(id));
  if (kept) return Promise.resolve(kept);
  let request = pending.get(id);
  if (!request) {
    request = getStoryCover({ id })
      .then(({ cover }) => {
        const match = cover ? /^data:([^;]+);base64,(.+)$/.exec(cover) : null;
        if (!match?.[1] || !match[2]) return cover;
        return saveBase64(coverName(id), match[2], match[1]);
      })
      .catch(() => null)
      .finally(() => pending.delete(id));
    pending.set(id, request);
  }
  return request;
}

export function StoryCover({ id, title, style, radius }: { id: string; title: string; style?: ViewStyle; radius: number }) {
  const c = useThemeColors();
  const [uri, setUri] = useState<string | null>(() => mediaUri(coverName(id)));

  useEffect(() => {
    let live = true;
    void loadCover(id).then((next) => {
      if (live) setUri(next);
    });
    return () => {
      live = false;
    };
  }, [id]);

  return (
    <View
      style={[
        { borderRadius: radius, overflow: "hidden", backgroundColor: c.secondary, borderWidth: 1, borderColor: `${c.foreground}1a` },
        style,
      ]}
    >
      {uri ? (
        <Image source={{ uri }} style={{ flex: 1 }} contentFit="cover" transition={200} accessibilityLabel={`Cover of ${title}`} />
      ) : (
        <LinearGradient colors={[c.secondary, c.card]} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <SymbolView {...symbolProps("sparkles")} size={36} tintColor={c.primary} />
        </LinearGradient>
      )}
    </View>
  );
}
