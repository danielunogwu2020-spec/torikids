import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { View } from "react-native";

import { Meter } from "@/components/native";
import { PrimaryButton, Row, Screen, SectionTitle } from "@/components/tk";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAppData } from "@/lib/app-data";
import { isLinkSet, MANAGE_PLAN_URL } from "@/lib/checkout-links";

import { useRestorePurchase } from "./plan";

export default function ManagePlan() {
  const router = useRouter();
  const toast = useToast();
  const { account } = useAppData();
  const { restore, restoring } = useRestorePurchase();

  const manage = () => {
    if (!isLinkSet(MANAGE_PLAN_URL)) return toast.show({ message: "Plan management isn't connected yet." });
    void Linking.openURL(MANAGE_PLAN_URL);
  };

  if (!account) {
    return (
      <Screen>
        <Text className="text-muted-foreground">Your plan appears here once you're online.</Text>
      </Screen>
    );
  }

  const renews = account.renewsAt
    ? new Date(account.renewsAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <Screen>
      <Text variant="title">{account.premium ? "ToriKids Premium" : "ToriKids Free"}</Text>
      <Text className="mt-stack text-muted-foreground">
        {account.premium
          ? `${account.billingInterval === "annual" ? "Billed yearly" : "Billed monthly"}${renews ? ` · renews ${renews}` : ""}`
          : "1 child profile, 3 stories and standard narration."}
      </Text>

      <View className="mt-group gap-inset">
        <Meter
          kind="bar"
          label={account.storyLimitMonthly ? "Stories this month" : "Free stories"}
          value={account.storiesUsed}
          max={account.storyLimit}
          valueText={`${account.storiesUsed} of ${account.storyLimit}`}
        />
        <Meter
          kind="bar"
          label="Child profiles"
          value={account.childProfiles}
          max={account.childProfileLimit}
          valueText={`${account.childProfiles} of ${account.childProfileLimit}`}
        />
      </View>

      <SectionTitle>Plan</SectionTitle>
      {account.premium ? (
        <>
          <Row icon="arrow.triangle.2.circlepath" label="Change plan" detail="Switch between monthly and annual" onPress={manage} />
          <Row icon="xmark.circle" label="Cancel plan" detail="You keep Premium until the paid period ends" onPress={manage} last />
        </>
      ) : (
        <Row icon="star" label="See ToriKids Premium" detail="Monthly and annual plans" onPress={() => router.push("/plan")} last />
      )}

      <View className="mt-group">
        <PrimaryButton quiet label="Restore purchase" busy={restoring} onPress={restore} />
      </View>
    </Screen>
  );
}
