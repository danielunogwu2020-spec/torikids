import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { Pressable, View } from "react-native";

import { StoryCover } from "@/components/StoryCover";
import { HeaderActions } from "@/components/native";
import { Chip, Nori, PrimaryButton, Screen, SectionTitle } from "@/components/tk";
import { Shelf } from "@/components/ui/Shelf";
import { Text } from "@/components/ui/Text";
import { refreshAppData, setActiveChild, useAppData, type StorySummary } from "@/lib/app-data";
import { useSession } from "@/lib/supabase-auth";
import { radius } from "@/lib/theme";

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default function StoryShelf() {
  const router = useRouter();
  const { session, loading } = useSession();
  const { account, children, stories, activeChildId, offline, loaded } = useAppData();

  useFocusEffect(
    useCallback(() => {
      if (session) void refreshAppData();
    }, [session]),
  );

  if (!loading && !session) return <Redirect href="/welcome" />;
  if (loaded && !offline && children?.length === 0) return <Redirect href="/onboarding" />;

  const child = children?.find((entry) => entry.id === activeChildId) ?? children?.[0];
  const mine = (stories ?? []).filter((story) => story.ready && (!child || story.childId === child.id));
  const tonight = mine[0];
  const shelf = mine.slice(1);
  const open = (story: StorySummary) => router.push({ pathname: "/story/[id]", params: { id: story.id } });

  const left = account ? Math.max(0, account.storyLimit - account.storiesUsed) : null;
  const newStory = () => router.push(left === 0 ? "/plan" : "/create");

  return (
    <>
      <HeaderActions actions={[{ icon: "person.2", label: "Family", onPress: () => router.push("/family") }]} />
      <Screen footer={<PrimaryButton label="New story" onPress={newStory} />}>
        <Text className="text-muted-foreground">{greeting()}</Text>
        <Text className="font-display text-[34px] leading-[42px]">{child ? `${child.name}'s stories` : "Your stories"}</Text>
        {offline ? (
          <Text variant="caption" className="mt-inline">
            You're offline. Stories saved on this phone still play.
          </Text>
        ) : null}

        {children && children.length > 1 ? (
          <View className="mt-inset flex-row flex-wrap gap-stack">
            {children.map((entry) => (
              <Chip key={entry.id} label={entry.name} selected={entry.id === child?.id} onPress={() => setActiveChild(entry.id)} />
            ))}
          </View>
        ) : null}

        {!loaded ? (
          <View className="mt-group gap-item">
            <View className="aspect-[4/3] rounded-hero bg-secondary" />
            <View className="h-[28px] w-2/3 rounded-control bg-secondary" />
          </View>
        ) : tonight ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Listen to ${tonight.title}`}
            onPress={() => open(tonight)}
            className="mt-group active:opacity-90"
          >
            <StoryCover id={tonight.id} title={tonight.title} radius={radius.hero} style={{ aspectRatio: 4 / 3 }} />
            <Text className="mt-item font-display text-[28px] leading-[34px]">{tonight.title}</Text>
            <Text variant="caption">
              {tonight.theme} · {tonight.minutes} min · tap to listen
            </Text>
          </Pressable>
        ) : (
          <View className="mt-group items-center">
            <Nori size={120} />
            <Text className="mt-item text-center text-muted-foreground">
              {child ? `${child.name}'s first story is one tap away.` : "Your first story is one tap away."}
            </Text>
          </View>
        )}

        {shelf.length > 0 ? (
          <>
            <SectionTitle>Story shelf</SectionTitle>
            <Shelf
              data={shelf}
              keyExtractor={(story) => story.id}
              itemWidth={148}
              renderItem={(story) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Listen to ${story.title}`}
                  onPress={() => open(story)}
                  className="active:opacity-80"
                >
                  <StoryCover id={story.id} title={story.title} radius={radius.card} style={{ width: 148, height: 148 }} />
                  <Text className="mt-stack font-bodybold text-[15px] leading-[20px]">{story.title}</Text>
                </Pressable>
              )}
            />
          </>
        ) : null}

        {account && left !== null ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(account.premium ? "/manage-plan" : "/plan")}
            className="mt-group min-h-[44px] justify-center active:opacity-70"
          >
            <Text variant="caption">
              {account.premium
                ? `Premium · ${left} of ${account.storyLimit} stories left this month`
                : `${left} of ${account.storyLimit} free stories left · See Premium`}
            </Text>
          </Pressable>
        ) : null}
      </Screen>
    </>
  );
}
