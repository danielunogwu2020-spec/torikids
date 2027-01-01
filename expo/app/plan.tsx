import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { PrimaryButton, Screen } from "@/components/tk";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { refreshAppData, useAppData } from "@/lib/app-data";
import { isLinkSet, PAY_HELP, PLANS, type PlanChoice } from "@/lib/checkout-links";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const BENEFITS = [
  "Up to 3 child profiles",
  "30 new stories every month",
  "Stories narrated in your own voice",
  "Offline downloads for saved stories",
  "Printable PDF storybooks",
];

/** Asks the backend again whether this account has premium, and says what it found. */
export function useRestorePurchase(): { restore: () => Promise<void>; restoring: boolean } {
  const toast = useToast();
  const [restoring, setRestoring] = useState(false);
  const restore = async () => {
    setRestoring(true);
    await refreshAppData();
    setRestoring(false);
    // Read after the refresh: the hook's own copy is from before it.
    toast.show({ message: latestPremium() ? "Premium restored on this phone" : "No Premium plan was found for this account" });
  };
  return { restore, restoring };
}

let premiumNow = false;
const latestPremium = () => premiumNow;

export default function Paywall() {
  const router = useRouter();
  const c = useThemeColors();
  const { account } = useAppData();
  premiumNow = account?.premium ?? false;
  const [choice, setChoice] = useState<PlanChoice>("annual");
  const { restore, restoring } = useRestorePurchase();
  const [payHelp, setPayHelp] = useState(false);
  const usedUp = account ? !account.premium && account.storiesUsed >= account.storyLimit : false;

  const checkout = () => {
    const url = PLANS[choice].checkoutUrl;
    if (!isLinkSet(url)) return setPayHelp(true);
    void Linking.openURL(url);
  };

  if (account?.premium) {
    return (
      <Screen footer={<PrimaryButton label="See your plan" onPress={() => router.replace("/manage-plan")} />}>
        <Text variant="title">You're on Premium</Text>
        <Text className="mt-stack text-muted-foreground">Everything below is already yours.</Text>
        <Benefits />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <View className="gap-stack">
          {payHelp ? (
            <View accessibilityLiveRegion="polite" className="gap-stack rounded-card border border-border bg-card px-inset py-item">
              <Text className="font-bodybold">
                Contact {PAY_HELP.contactName} on {PAY_HELP.phoneLabel}. Or pay using this link {PAY_HELP.payUrl}
              </Text>
              <View className="flex-row gap-item">
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void Linking.openURL(PAY_HELP.phoneUrl)}
                  className="min-h-[44px] flex-1 items-center justify-center rounded-card bg-secondary px-item active:opacity-80"
                >
                  <Text className="font-bodybold">Call {PAY_HELP.contactName}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => void Linking.openURL(PAY_HELP.payUrl)}
                  className="min-h-[44px] flex-1 items-center justify-center rounded-card bg-secondary px-item active:opacity-80"
                >
                  <Text className="font-bodybold">Open pay link</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
          <PrimaryButton label={`Continue with ${PLANS[choice].label}`} onPress={checkout} />
          <PrimaryButton quiet label="Restore purchase" busy={restoring} onPress={restore} />
        </View>
      }
    >
      <Text variant="title">{usedUp ? "Your 3 free stories are told" : "More stories, in your voice"}</Text>
      <Text className="mt-stack text-muted-foreground">
        {usedUp ? "Keep bedtime going with ToriKids Premium." : "ToriKids Premium grows with your family."}
      </Text>
      <Benefits />

      <View className="mt-group gap-item">
        {(Object.keys(PLANS) as PlanChoice[]).reverse().map((key) => {
          const plan = PLANS[key];
          const selected = choice === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setChoice(key)}
              style={{ borderColor: selected ? c.primary : c.border }}
              className={cn("min-h-[76px] flex-row items-center gap-item rounded-card border-2 px-inset py-item active:opacity-80", selected ? "bg-secondary" : "bg-card")}
            >
              <SymbolView {...symbolProps(selected ? "checkmark.circle.fill" : "circle", { android: selected ? "check_circle" : "radio_button_unchecked" })} size={24} tintColor={selected ? c.primary : c.mutedForeground} />
              <View className="flex-1">
                <Text className="font-bodybold">{plan.label}</Text>
                <Text variant="caption">{plan.note}</Text>
              </View>
              <View className="items-end">
                <Text className="font-display text-[22px] leading-[28px]">{plan.price}</Text>
                <Text variant="caption">{plan.per}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text variant="caption" className="mt-inset">
        Free stays free: 1 child profile, 3 stories and standard narration.
      </Text>
    </Screen>
  );
}

function Benefits() {
  const c = useThemeColors();
  return (
    <View className="mt-group gap-item">
      {BENEFITS.map((benefit) => (
        <View key={benefit} className="flex-row items-center gap-item">
          <SymbolView {...symbolProps("checkmark")} size={20} tintColor={c.primary} />
          <Text className="flex-1">{benefit}</Text>
        </View>
      ))}
    </View>
  );
}
