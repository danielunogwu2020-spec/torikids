import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { ChildForm, type ChildDetails } from "@/components/ChildForm";
import { Chip, Nori, Problem, Screen } from "@/components/tk";
import { Text } from "@/components/ui/Text";
import { ApiError, createChild, createStory } from "@/lib/api.gen";
import { refreshAppData, setActiveChild, type Child } from "@/lib/app-data";
import { useSession } from "@/lib/supabase-auth";
import { THEMES } from "@/lib/story-options";

// Sign-up → child → theme → listen. Everything else about the first story is chosen for the parent.
export default function Onboarding() {
  const router = useRouter();
  const { session, loading } = useSession();
  const { add } = useLocalSearchParams<{ add?: string }>();
  const [busy, setBusy] = useState(false);
  const [child, setChild] = useState<Child | null>(null);
  const [theme, setTheme] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (!loading && !session) return <Redirect href="/welcome" />;

  const saveChild = async (details: ChildDetails) => {
    setBusy(true);
    setProblem(null);
    try {
      const created = await createChild(details);
      setActiveChild(created.id);
      await refreshAppData();
      setActiveChild(created.id);
      if (add) router.back();
      else setChild(created);
    } catch (error) {
      if (error instanceof ApiError && error.status === 402) router.replace("/plan");
      else setProblem("We couldn't save the profile. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const writeStory = async (chosen: string) => {
    if (!child) return;
    setTheme(chosen);
    setProblem(null);
    try {
      const story = await createStory({
        childId: child.id,
        hero: "Me",
        setting: "Moonlight village",
        theme: chosen,
        language: "english",
        lengthMinutes: 3,
        narrator: "alloy",
      });
      void refreshAppData();
      router.replace({ pathname: "/story/[id]", params: { id: story.id, play: "1" } });
    } catch (error) {
      setTheme(null);
      if (error instanceof ApiError && error.status === 402) router.replace("/plan");
      else setProblem("The story didn't arrive. Check your connection and pick a theme again.");
    }
  };

  if (child && theme) {
    return (
      <Screen top>
        <View className="items-center pt-hero">
          <Nori size={140} />
          <Text variant="title" className="mt-group text-center">
            Nori is writing {child.name}'s story
          </Text>
          <Text className="mt-stack text-center text-muted-foreground">
            A gentle tale about {theme.toLowerCase()}. This takes about 20 seconds.
          </Text>
        </View>
      </Screen>
    );
  }

  if (child) {
    return (
      <Screen top>
        <Text variant="title">What should tonight's story be about?</Text>
        <Text className="mt-stack text-muted-foreground">Tap one and {child.name}'s first story begins.</Text>
        <View className="mt-group flex-row flex-wrap gap-item">
          {THEMES.map((option) => (
            <Chip key={option.label} label={option.label} icon={option.icon} selected={false} onPress={() => writeStory(option.label)} />
          ))}
        </View>
        {problem ? <Problem message={problem} onRetry={() => setProblem(null)} /> : null}
      </Screen>
    );
  }

  return (
    <Screen top>
      <Text variant="title">{add ? "Add a child" : "Who is the story for?"}</Text>
      <Text className="mt-stack text-muted-foreground">Their name appears in every story.</Text>
      <ChildForm busy={busy} onSubmit={saveChild} onPrivacy={() => router.push("/privacy")} />
      {problem ? <Text className="mt-item text-destructive">{problem}</Text> : null}
    </Screen>
  );
}
