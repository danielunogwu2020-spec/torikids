import { requireOptionalNativeModule } from "expo";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { StoryCover } from "@/components/StoryCover";
import { HeaderActions } from "@/components/native";
import { PrimaryButton, Problem } from "@/components/tk";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getStory } from "@/lib/api.gen";
import { readSavedStory, removeSavedStory, saveStoryOffline, savedStoryIds, useAppData, voiceConsentGiven, type Story } from "@/lib/app-data";
import { impact, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { audioApi, useNarration, useSilentNarration, type Narration } from "@/lib/narration";
import { symbolProps } from "@/lib/symbols";
import { radius, space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type PrintApi = typeof import("expo-print");
const printApi: PrintApi | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoPrint") ? (require("expo-print") as PrintApi) : null;

const escapeHtml = (text: string) => text.replace(/[&<>]/g, (char) => (char === "&" ? "&amp;" : char === "<" ? "&lt;" : "&gt;"));

function storyHtml(story: Story): string {
  const pages = story.pages.map((page) => `<p>${escapeHtml(page.text)}</p>`).join("");
  const moral = story.moral ? `<p class="moral">${escapeHtml(story.moral)}</p>` : "";
  return `<html><head><meta charset="utf-8"><style>body{font-family:Georgia,serif;font-size:16pt;line-height:1.6;margin:48px;color:#1c1c1c}h1{font-size:30pt;margin:0 0 4px}small{color:#666}p{margin:0 0 18px}.moral{font-style:italic;margin-top:32px}</style></head><body><h1>${escapeHtml(story.title)}</h1><small>A ToriKids bedtime story</small><hr>${pages}${moral}</body></html>`;
}

export default function StoryScreen() {
  const { id, play } = useLocalSearchParams<{ id: string; play?: string }>();
  const [story, setStory] = useState<Story | null>(null);
  const [problem, setProblem] = useState(false);

  const load = useCallback(async () => {
    setProblem(false);
    // A story saved on this phone opens at once, with or without a connection.
    const saved = await readSavedStory(id);
    if (saved) return setStory(saved);
    try {
      setStory(await getStory({ id }));
    } catch {
      setProblem(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const c = useThemeColors();
  if (problem) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, justifyContent: "center", padding: space.margin }}>
        <Problem message="This story couldn't be opened. It isn't saved on this phone, and there's no connection." onRetry={load} />
      </View>
    );
  }
  if (!story) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.margin, gap: space.item }}>
        <View className="aspect-[16/10] rounded-hero bg-secondary" />
        <View className="h-[34px] w-3/4 rounded-control bg-secondary" />
        <View className="h-[120px] rounded-control bg-secondary" />
      </View>
    );
  }
  return audioApi ? <WithSound audio={audioApi} story={story} autoplay={play === "1"} /> : <WithoutSound story={story} />;
}

function WithSound({ audio, story, autoplay }: { audio: NonNullable<typeof audioApi>; story: Story; autoplay: boolean }) {
  return <Reader story={story} narration={useNarration(audio, story, autoplay)} />;
}

function WithoutSound({ story }: { story: Story }) {
  return <Reader story={story} narration={useSilentNarration()} />;
}

const SLEEP_STEPS = [0, 10, 20, 30];

function Reader({ story, narration }: { story: Story; narration: Narration }) {
  const router = useRouter();
  const toast = useToast();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { account } = useAppData();
  const premium = account?.premium ?? false;
  const [dim, setDim] = useState(false);
  const [sleep, setSleep] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState<number | null>(null);
  const { page, pause } = narration;
  const last = story.pages.length - 1;

  useEffect(() => {
    void savedStoryIds().then((ids) => setSaved(ids.includes(story.id)));
  }, [story.id]);

  // Sleep timer: the narration stops by itself and the screen goes dark.
  useEffect(() => {
    if (!sleep) return;
    const timer = setTimeout(() => {
      pause();
      setDim(true);
      setSleep(0);
    }, sleep * 60_000);
    return () => clearTimeout(timer);
  }, [pause, sleep]);

  const saveOffline = async () => {
    if (!premium) return router.push("/plan");
    if (saved) {
      await removeSavedStory(story.id);
      setSaved(false);
      toast.show({ message: "Removed from this phone" });
      return;
    }
    try {
      for (let index = 0; index <= last; index++) {
        setSaving(index + 1);
        await narration.keepPage(index);
      }
      await saveStoryOffline(story);
      setSaved(true);
      toast.show({ message: "Saved. This story now plays without internet." });
    } catch {
      toast.show({ message: "Couldn't save the story. Check your connection and try again." });
    } finally {
      setSaving(null);
    }
  };

  const print = async () => {
    if (!premium) return router.push("/plan");
    if (!printApi) return toast.show({ message: "Printing needs the latest version of the app." });
    try {
      await printApi.printAsync({ html: storyHtml(story) });
    } catch {
      // Closing the print sheet is not a failure.
    }
  };

  const myVoice = async () => {
    if (!premium) return router.push("/plan");
    if (!narration.available) return toast.show({ message: "Recording needs the latest version of the app." });
    if (!(await voiceConsentGiven())) return router.push("/voice");
    impact();
    const wasRecording = narration.recording;
    const ok = await narration.record();
    if (!ok) toast.show({ message: "The microphone is off for ToriKids. Turn it on in your phone's settings to record." });
    else if (wasRecording) toast.show({ message: `Page ${page + 1} now plays in your voice` });
  };

  const text = story.pages[page]?.text ?? "";
  const showEnding = page === last;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <HeaderActions
        actions={[
          {
            icon: "ellipsis.circle",
            label: "More",
            menu: [
              {
                label: saving ? `Saving ${saving} of ${last + 1}…` : saved ? "Remove from this phone" : "Save for offline",
                icon: "square.and.arrow.down",
                onPress: saveOffline,
              },
              { label: "Print or save as PDF", icon: "printer", onPress: print },
            ],
          },
        ]}
      />
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[readable, { paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: space.group }]}>
          <StoryCover id={story.id} title={story.title} radius={radius.hero} style={{ aspectRatio: 16 / 10 }} />
          <Text className="mt-inset font-display text-[28px] leading-[34px]">{story.title}</Text>
          <Text variant="caption">
            Page {page + 1} of {last + 1}
            {narration.inMyVoice ? " · in your voice" : ""}
          </Text>
          <Text className="mt-inset font-story text-[22px] leading-[36px]">{text}</Text>

          {showEnding ? (
            <View className="mt-group">
              {story.moral ? <Text className="font-story text-[20px] leading-[30px] text-primary">{story.moral}</Text> : null}
              {story.questions.length > 0 ? (
                <>
                  <Text className="mb-stack mt-group font-bodybold text-[15px] text-muted-foreground">Talk about it</Text>
                  {story.questions.map((question) => (
                    <Text key={question} className="mb-stack">
                      {question}
                    </Text>
                  ))}
                </>
              ) : null}
              {narration.ended ? <Text className="mt-inset font-display text-[22px] leading-[30px]">The end. Sleep well.</Text> : null}
            </View>
          ) : null}
          {narration.failed ? (
            <Text className="mt-inset text-destructive">The narration couldn't be loaded. Check your connection and press play again.</Text>
          ) : null}
          {!narration.available ? (
            <Text variant="caption" className="mt-inset">
              Narration needs the latest version of the app. You can still read the story aloud.
            </Text>
          ) : null}
        </ScrollView>
        {dim ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000000", opacity: 0.86 }]} /> : null}
      </View>

      <View style={[readable, { paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: insets.bottom + space.item }]}>
        <View className="flex-row justify-between gap-stack">
          <Option icon={dim ? "moon.fill" : "moon"} label={dim ? "Dimmed" : "Dim"} active={dim} onPress={() => setDim(!dim)} />
          <Option
            icon="moon.zzz"
            label={sleep ? `Sleep ${sleep} min` : "Sleep timer"}
            active={sleep > 0}
            onPress={() => setSleep(SLEEP_STEPS[(SLEEP_STEPS.indexOf(sleep) + 1) % SLEEP_STEPS.length] ?? 0)}
          />
          <Option
            icon={premium ? "mic" : "lock"}
            label={narration.recording ? "Stop" : "My voice"}
            active={narration.recording}
            onPress={myVoice}
          />
        </View>

        <View className="mt-item flex-row items-center justify-center gap-group">
          <Transport icon="backward.end.fill" label="Previous page" disabled={page === 0} onPress={() => narration.goTo(page - 1)} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={narration.playing || narration.waiting ? "Pause" : "Play"}
            disabled={!narration.available || narration.recording}
            onPress={() => {
              tick();
              narration.toggle();
            }}
            className={cn(
              "h-[76px] w-[76px] items-center justify-center rounded-full bg-primary active:opacity-80",
              (!narration.available || narration.recording) && "opacity-40",
            )}
          >
            <SymbolView
              {...symbolProps(narration.playing || narration.waiting ? "pause.fill" : "play.fill")}
              size={34}
              tintColor={c.primaryForeground}
            />
          </Pressable>
          <Transport icon="forward.end.fill" label="Next page" disabled={page === last} onPress={() => narration.goTo(page + 1)} />
        </View>
        {narration.ended ? (
          <View className="mt-item">
            <PrimaryButton quiet label="Back to the shelf" onPress={() => router.back()} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Option({ icon, label, active, onPress }: { icon: SFSymbol; label: string; active: boolean; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn("min-h-[48px] flex-1 flex-row items-center justify-center gap-inline rounded-full px-stack active:opacity-80", active ? "bg-primary" : "bg-secondary")}
    >
      <SymbolView {...symbolProps(icon)} size={18} tintColor={active ? c.primaryForeground : c.foreground} />
      <Text className={cn("text-[14px]", active ? "font-bodybold text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

function Transport({ icon, label, disabled, onPress }: { icon: SFSymbol; label: string; disabled: boolean; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn("h-[56px] w-[56px] items-center justify-center rounded-full bg-secondary active:opacity-80", disabled && "opacity-40")}
    >
      <SymbolView {...symbolProps(icon)} size={24} tintColor={c.foreground} />
    </Pressable>
  );
}
