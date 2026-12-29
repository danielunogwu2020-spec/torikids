import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { Chip, Nori, PrimaryButton, Screen, SectionTitle } from "@/components/tk";
import { Text } from "@/components/ui/Text";
import { ApiError, createStory } from "@/lib/api.gen";
import { refreshAppData, useAppData } from "@/lib/app-data";
import { HEROES, NARRATORS, SETTINGS, THEMES, type NarratorVoice } from "@/lib/story-options";

export default function NewStory() {
  const router = useRouter();
  const { children, activeChildId } = useAppData();
  const child = children?.find((entry) => entry.id === activeChildId) ?? children?.[0];
  const [hero, setHero] = useState("Me");
  const [setting, setSetting] = useState("Moonlight village");
  const [theme, setTheme] = useState("Kindness");
  const [language, setLanguage] = useState<"english" | "pidgin">("english");
  const [minutes, setMinutes] = useState<"3" | "5" | "10">("5");
  const [narrator, setNarrator] = useState<NarratorVoice>("alloy");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const write = async () => {
    if (!child) return;
    setBusy(true);
    setProblem(null);
    try {
      const story = await createStory({ childId: child.id, hero, setting, theme, language, lengthMinutes: Number(minutes), narrator });
      void refreshAppData();
      router.replace({ pathname: "/story/[id]", params: { id: story.id, play: "1" } });
    } catch (error) {
      setBusy(false);
      if (error instanceof ApiError && error.status === 402) router.replace("/plan");
      else setProblem("The story didn't arrive. Check your connection and try again.");
    }
  };

  if (busy) {
    return (
      <Screen>
        <View className="items-center pt-pause">
          <Nori size={140} />
          <Text variant="title" className="mt-group text-center">
            Nori is writing {child?.name ?? "the"}'s story
          </Text>
          <Text className="mt-stack text-center text-muted-foreground">
            A {minutes}-minute tale about {theme.toLowerCase()}. This takes about 20 seconds.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <View className="gap-stack">
          {problem ? <Text className="text-destructive">{problem}</Text> : null}
          <PrimaryButton label={child ? `Write ${child.name}'s story` : "Write the story"} disabled={!child} onPress={write} />
        </View>
      }
    >
      <SectionTitle>The lesson</SectionTitle>
      <View className="flex-row flex-wrap gap-stack">
        {THEMES.map((option) => (
          <Chip key={option.label} label={option.label} icon={option.icon} selected={theme === option.label} onPress={() => setTheme(option.label)} />
        ))}
      </View>

      <SectionTitle>The hero</SectionTitle>
      <View className="flex-row flex-wrap gap-stack">
        {HEROES.map((option) => (
          <Chip key={option} label={option} selected={hero === option} onPress={() => setHero(option)} />
        ))}
      </View>

      <SectionTitle>The place</SectionTitle>
      <View className="flex-row flex-wrap gap-stack">
        {SETTINGS.map((option) => (
          <Chip key={option} label={option} selected={setting === option} onPress={() => setSetting(option)} />
        ))}
      </View>

      <SectionTitle>Language</SectionTitle>
      <SegmentedControl
        options={[
          { label: "English", value: "english" },
          { label: "Pidgin", value: "pidgin" },
        ]}
        value={language}
        onChange={setLanguage}
      />

      <SectionTitle>Length</SectionTitle>
      <SegmentedControl
        options={[
          { label: "3 min", value: "3" },
          { label: "5 min", value: "5" },
          { label: "10 min", value: "10" },
        ]}
        value={minutes}
        onChange={setMinutes}
      />

      <SectionTitle>Narrator</SectionTitle>
      <SegmentedControl options={NARRATORS.map((option) => ({ label: option.label, value: option.value }))} value={narrator} onChange={setNarrator} />
    </Screen>
  );
}
