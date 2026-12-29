import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView, type SFSymbol } from "expo-symbols";
import type { ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** A scrolling screen in one readable column, with an optional action pinned in thumb reach. */
export function Screen({ children, top, footer }: { children: ReactNode; top?: boolean; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          readable,
          {
            paddingHorizontal: space.margin,
            paddingTop: (top ? insets.top : 0) + space.inset,
            paddingBottom: footer ? space.group : insets.bottom + space.group,
          },
        ]}
      >
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={[
            readable,
            { paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: insets.bottom + space.item },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function PrimaryButton({
  label,
  onPress,
  busy,
  disabled,
  quiet,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** A second action beside the primary one: tinted, not filled. */
  quiet?: boolean;
}) {
  const c = useThemeColors();
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn(
        "min-h-[56px] flex-row items-center justify-center gap-stack rounded-full px-margin active:opacity-80",
        quiet ? "bg-secondary" : "bg-primary",
        disabled && "opacity-50",
      )}
    >
      {busy ? <ActivityIndicator color={quiet ? c.foreground : c.primaryForeground} /> : null}
      <Text className={cn("font-bodybold text-[17px]", quiet ? "text-foreground" : "text-primary-foreground")}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected: boolean; onPress: () => void; icon?: SFSymbol }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn(
        "min-h-[48px] flex-row items-center gap-stack rounded-full px-inset active:opacity-80",
        selected ? "bg-primary" : "bg-secondary",
      )}
    >
      {icon ? <SymbolView {...symbolProps(icon)} size={20} tintColor={selected ? c.primaryForeground : c.primary} /> : null}
      <Text className={cn("text-[16px]", selected ? "font-bodybold text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="mb-item mt-group font-bodybold text-[15px] text-muted-foreground">
      {children}
    </Text>
  );
}

/** One row of a settings-style list: the whole row is the target. */
export function Row({
  icon,
  label,
  detail,
  onPress,
  danger,
  last,
}: {
  icon: SFSymbol;
  label: string;
  detail?: string;
  onPress?: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  const c = useThemeColors();
  const color = danger ? c.destructive : c.foreground;
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-[60px] flex-row items-center gap-item active:opacity-70"
    >
      <SymbolView {...symbolProps(icon)} size={22} tintColor={danger ? c.destructive : c.primary} />
      <View className={cn("min-h-[60px] flex-1 flex-row items-center gap-item border-border py-stack", !last && "border-b-hairline")}>
        <View className="flex-1">
          <Text style={{ color }}>{label}</Text>
          {detail ? <Text variant="caption">{detail}</Text> : null}
        </View>
        {onPress && !danger ? <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={c.mutedForeground} /> : null}
      </View>
    </Pressable>
  );
}

/** Nori in the lantern glow: the app's own mark, used where a screen opens. */
export function Nori({ size = 120 }: { size?: number }) {
  const c = useThemeColors();
  return (
    <View style={{ width: size * 1.5, height: size * 1.5, alignItems: "center", justifyContent: "center" }}>
      <LinearGradient
        colors={[`${c.primary}55`, `${c.primary}00`]}
        style={{ position: "absolute", width: size * 1.5, height: size * 1.5, borderRadius: size }}
      />
      <Image
        source={require("../assets/nori.png")}
        style={{ width: size, height: size }}
        contentFit="contain"
        accessibilityLabel="Nori the firefly"
      />
    </View>
  );
}

/** A short plain message with one way onward, for a failed load. */
export function Problem({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View className="items-center gap-item py-pause">
      <Text className="text-center text-muted-foreground">{message}</Text>
      <PrimaryButton quiet label="Try again" onPress={onRetry} />
    </View>
  );
}
