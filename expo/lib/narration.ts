import { requireOptionalNativeModule } from "expo";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

import { narrateStoryPage } from "@/lib/api.gen";
import { narrationName, voiceClipName, type Story } from "@/lib/app-data";
import { keepRecording, mediaUri, saveBase64 } from "@/lib/media";

type AudioApi = typeof import("expo-audio");

// Sound needs a version of the app that includes the audio module; without it the story is still readable.
export const audioApi: AudioApi | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoAudio") ? (require("expo-audio") as AudioApi) : null;

export interface Narration {
  available: boolean;
  page: number;
  playing: boolean;
  /** Fetching this page's narration. */
  waiting: boolean;
  failed: boolean;
  /** The last page finished playing. */
  ended: boolean;
  recording: boolean;
  /** This page plays in the parent's own voice. */
  inMyVoice: boolean;
  toggle: () => void;
  goTo: (page: number) => void;
  pause: () => void;
  /** Starts or stops recording this page; resolves false when the microphone is not allowed. */
  record: () => Promise<boolean>;
  /** Fetches and keeps one page's narration, for saving a story offline. */
  keepPage: (page: number) => Promise<void>;
}

export async function fetchNarration(storyId: string, page: number): Promise<string> {
  const kept = mediaUri(narrationName(storyId, page));
  if (kept) return kept;
  const audio = await narrateStoryPage({ id: storyId, page });
  return saveBase64(narrationName(storyId, page), audio.audioBase64, audio.mimeType);
}

/** The inert narration of a phone without the audio module. */
export function useSilentNarration(): Narration {
  const [page, setPage] = useState(0);
  return {
    available: false,
    page,
    playing: false,
    waiting: false,
    failed: false,
    ended: false,
    recording: false,
    inMyVoice: false,
    toggle: () => {},
    goTo: setPage,
    pause: () => {},
    record: () => Promise.resolve(false),
    keepPage: () => Promise.resolve(),
  };
}

export function useNarration(Audio: AudioApi, story: Story, autoplay: boolean): Narration {
  const last = story.pages.length - 1;
  const player = Audio.useAudioPlayer(null);
  const status = Audio.useAudioPlayerStatus(player);
  const recorder = Audio.useAudioRecorder(Audio.RecordingPresets.HIGH_QUALITY);
  const [page, setPage] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState(false);
  const [recording, setRecording] = useState(false);
  const [clips, setClips] = useState(0);
  // The page whose sound is loaded in the player, and a counter that drops answers to superseded requests.
  const loaded = useRef<number | null>(null);
  const request = useRef(0);

  useEffect(() => {
    Audio.setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
  }, [Audio]);

  const play = useCallback(
    async (index: number) => {
      const mine = ++request.current;
      setWaiting(true);
      setFailed(false);
      setEnded(false);
      try {
        const uri = mediaUri(voiceClipName(story.id, index)) ?? (await fetchNarration(story.id, index));
        if (mine !== request.current) return;
        player.replace({ uri });
        loaded.current = index;
        player.play();
      } catch {
        if (mine === request.current) setFailed(true);
      } finally {
        if (mine === request.current) setWaiting(false);
      }
    },
    [player, story.id],
  );

  const pause = useCallback(() => {
    request.current++;
    setWaiting(false);
    player.pause();
  }, [player]);

  const goTo = useCallback(
    (index: number) => {
      const next = Math.max(0, Math.min(last, index));
      const wasPlaying = status.playing || waiting;
      setPage(next);
      setEnded(false);
      if (wasPlaying) void play(next);
      else {
        pause();
        loaded.current = null;
      }
    },
    [last, pause, play, status.playing, waiting],
  );

  const toggle = useCallback(() => {
    if (status.playing || waiting) pause();
    else if (loaded.current === page && !ended) player.play();
    else void play(page);
  }, [ended, page, pause, play, player, status.playing, waiting]);

  // When a page finishes, the next one follows by itself; after the last, the story has ended.
  const finishedFor = useRef(-1);
  useEffect(() => {
    if (!status.didJustFinish || loaded.current !== page || finishedFor.current === request.current) return;
    finishedFor.current = request.current;
    if (page < last) {
      setPage(page + 1);
      void play(page + 1);
    } else {
      loaded.current = null;
      setEnded(true);
    }
  }, [last, page, play, status.didJustFinish]);

  const started = useRef(false);
  useEffect(() => {
    if (!autoplay || started.current) return;
    started.current = true;
    void play(0);
  }, [autoplay, play]);

  const record = useCallback(async () => {
    if (recording) {
      await recorder.stop();
      if (recorder.uri) keepRecording(voiceClipName(story.id, page), recorder.uri);
      await Audio.setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, shouldPlayInBackground: true });
      loaded.current = null;
      setRecording(false);
      setClips((count) => count + 1);
      return true;
    }
    const permission = await Audio.requestRecordingPermissionsAsync();
    if (!permission.granted) return false;
    pause();
    await Audio.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    setRecording(true);
    return true;
  }, [Audio, page, pause, recorder, recording, story.id]);

  const keepPage = useCallback((index: number) => fetchNarration(story.id, index).then(() => undefined), [story.id]);

  return {
    available: true,
    page,
    playing: status.playing,
    waiting,
    failed,
    ended,
    recording,
    inMyVoice: clips >= 0 && mediaUri(voiceClipName(story.id, page)) !== null,
    toggle,
    goTo,
    pause,
    record,
    keepPage,
  };
}
