import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import {
  getAccount,
  listChildren,
  listStories,
  type GetAccountOutput,
  type GetStoryOutput,
  type ListChildrenOutput,
  type ListStoriesOutput,
} from "@/lib/api.gen";
import { removeMedia } from "@/lib/media";

export type Account = GetAccountOutput;
export type Child = ListChildrenOutput["children"][number];
export type StorySummary = ListStoriesOutput["stories"][number];
export type Story = GetStoryOutput;

interface AppData {
  account: Account | null;
  children: Child[] | null;
  stories: StorySummary[] | null;
  activeChildId: string | null;
  // True while the last refresh failed, so screens show the last known shelf with an offline note.
  offline: boolean;
  loaded: boolean;
}

const CACHE_KEY = "torikids:home";
const empty: AppData = { account: null, children: null, stories: null, activeChildId: null, offline: false, loaded: false };

let data: AppData = empty;
const listeners = new Set<() => void>();

function set(next: Partial<AppData>) {
  data = { ...data, ...next };
  listeners.forEach((listener) => listener());
  const { account, children, stories, activeChildId } = data;
  AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ account, children, stories, activeChildId })).catch(() => {});
}

export function useAppData(): AppData {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => data,
    () => data,
  );
}

let restoring: Promise<void> | null = null;
/** Draws the last known shelf first, so opening the app on a slow connection is never an empty screen. */
function restore(): Promise<void> {
  restoring ??= AsyncStorage.getItem(CACHE_KEY)
    .then((raw) => {
      if (raw && !data.loaded) data = { ...data, ...(JSON.parse(raw) as Partial<AppData>) };
    })
    .catch(() => {});
  return restoring;
}

export async function refreshAppData(): Promise<void> {
  await restore();
  if (data.children) set({ loaded: true });
  try {
    const [account, children, stories] = await Promise.all([getAccount(), listChildren(), listStories()]);
    const stillThere = children.children.some((child) => child.id === data.activeChildId);
    set({
      account,
      children: children.children,
      stories: stories.stories,
      activeChildId: stillThere ? data.activeChildId : (children.children[0]?.id ?? null),
      offline: false,
      loaded: true,
    });
  } catch {
    set({ offline: true, loaded: true });
  }
}

export function setActiveChild(id: string) {
  set({ activeChildId: id });
}

/** Forgets everything kept for the signed-in parent: used on sign-out and account deletion. */
export async function clearAppData(): Promise<void> {
  data = { ...empty };
  listeners.forEach((listener) => listener());
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((key) => key.startsWith("torikids:")));
  removeMedia("");
}

// --- Stories saved for offline (a premium feature): the text here, covers and narration as files. ---

const savedKey = (id: string) => `torikids:saved:${id}`;
const SAVED_INDEX = "torikids:saved-index";

export async function savedStoryIds(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(SAVED_INDEX);
  return raw ? (JSON.parse(raw) as string[]) : [];
}

export async function readSavedStory(id: string): Promise<Story | null> {
  const raw = await AsyncStorage.getItem(savedKey(id));
  return raw ? (JSON.parse(raw) as Story) : null;
}

export async function saveStoryOffline(story: Story): Promise<void> {
  await AsyncStorage.setItem(savedKey(story.id), JSON.stringify(story));
  const ids = await savedStoryIds();
  if (!ids.includes(story.id)) await AsyncStorage.setItem(SAVED_INDEX, JSON.stringify([story.id, ...ids]));
}

export async function removeSavedStory(id: string): Promise<void> {
  await AsyncStorage.removeItem(savedKey(id));
  const ids = await savedStoryIds();
  await AsyncStorage.setItem(SAVED_INDEX, JSON.stringify(ids.filter((saved) => saved !== id)));
}

// --- Consent and the parent's own voice. Recordings never leave this phone. ---

const VOICE_CONSENT = "torikids:voice-consent";

export async function voiceConsentGiven(): Promise<boolean> {
  return (await AsyncStorage.getItem(VOICE_CONSENT)) !== null;
}

export async function giveVoiceConsent(): Promise<void> {
  await AsyncStorage.setItem(VOICE_CONSENT, new Date().toISOString());
}

/** Delete my voice: every recording and the consent with it. */
export async function deleteMyVoice(): Promise<void> {
  removeMedia("voice-");
  await AsyncStorage.removeItem(VOICE_CONSENT);
}

export const voiceClipName = (storyId: string, page: number) => `voice-${storyId}-${page}.m4a`;
export const narrationName = (storyId: string, page: number) => `narration-${storyId}-${page}.mp3`;
export const coverName = (storyId: string) => `cover-${storyId}.png`;
