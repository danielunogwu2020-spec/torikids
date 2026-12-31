import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { PrimaryButton, Row, Screen, SectionTitle } from "@/components/tk";
import { Text } from "@/components/ui/Text";
import { clearAppData, useAppData } from "@/lib/app-data";
import { signOut, useSession } from "@/lib/supabase-auth";

export default function Family() {
  const router = useRouter();
  const { session, loading } = useSession();
  const { children, account } = useAppData();
  const [leaving, setLeaving] = useState(false);

  if (!loading && !session) return <Redirect href="/welcome" />;

  const leave = async () => {
    setLeaving(true);
    try {
      await signOut();
      await clearAppData();
    } finally {
      setLeaving(false);
    }
  };

  return (
    <Screen top>
      <Text variant="title">Family</Text>
      <Text className="mt-stack text-muted-foreground">Signed in as {session?.user.email ?? "a parent"}</Text>

      <SectionTitle>Children</SectionTitle>
      {children?.length ? (
        children.map((child, index) => (
          <Row key={child.id} icon="person" label={child.name} last={index === children.length - 1} />
        ))
      ) : (
        <Text className="text-muted-foreground">Your child's profile appears here.</Text>
      )}

      <SectionTitle>Account</SectionTitle>
      <Row
        icon="star"
        label={account?.premium ? "ToriKids Premium" : "ToriKids Free"}
        detail="See your plan"
        onPress={() => router.push(account?.premium ? "/manage-plan" : "/plan")}
        last={!account?.owner}
      />
      {account?.owner ? (
        <Row
          icon="key"
          label="Owner tools"
          detail="Give or remove full access"
          onPress={() => router.push("/owner")}
          last
        />
      ) : null}

      <View className="mt-group gap-item">
        <PrimaryButton quiet label="Sign out" busy={leaving} onPress={leave} />
        <PrimaryButton quiet label="Back to stories" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
