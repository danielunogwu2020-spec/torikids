// The app's one narration call, shared by the web reader (/api/tts) and the phone API.

const NARRATION_INSTRUCTIONS =
  "Speak in a warm, gentle African bedtime storytelling voice. Slow, calming pace with expressive pauses. Natural, loving, and soothing for a child preparing to sleep.";

/** Asks the narrator for `text`; the answer streams SSE PCM, or MP3 bytes when `mp3` is set. */
export function requestSpeech(options: { text: string; voice: string; mp3: boolean; signal?: AbortSignal }): Promise<Response> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return Promise.resolve(new Response("Missing LOVABLE_API_KEY", { status: 500 }));
  return fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-4o-mini-tts",
      input: options.text.slice(0, 4000),
      voice: options.voice,
      stream_format: options.mp3 ? "audio" : "sse",
      response_format: options.mp3 ? "mp3" : "pcm",
      instructions: NARRATION_INSTRUCTIONS,
    }),
    ...(options.signal ? { signal: options.signal } : {}),
  });
}

/** One page of a story as spoken MP3, base64 encoded, for the phone app. */
export async function narrateMp3Base64(text: string, voice: string): Promise<string> {
  const res = await requestSpeech({ text, voice, mp3: true });
  if (!res.ok) throw new Error(`Narration failed [${res.status}]`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}
