import { createFileRoute } from "@tanstack/react-router";

// TTS proxy — client POSTs { text, voice, format } and receives either SSE PCM or MP3 audio.
export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const key = process.env.LOVABLE_API_KEY;
          if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });
          const body = (await request.json()) as { text?: string; voice?: string; format?: "sse" | "mp3" };
          if (!body.text) return new Response("Missing text", { status: 400 });

          const isMp3 = body.format === "mp3";
          const voice = body.voice || "alloy";
          const upstream = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "openai/gpt-4o-mini-tts",
              input: body.text.slice(0, 4000),
              voice,
              stream_format: isMp3 ? "audio" : "sse",
              response_format: isMp3 ? "mp3" : "pcm",
              instructions:
                "Speak in a warm, gentle African bedtime storytelling voice. Slow, calming pace with expressive pauses. Natural, loving, and soothing for a child preparing to sleep.",
            }),
            signal: request.signal,
          });
          if (!upstream.ok || !upstream.body) {
            const t = await upstream.text().catch(() => "");
            return new Response(t || "TTS failed", { status: upstream.status });
          }
          return new Response(upstream.body, {
            headers: {
              "Content-Type": isMp3 ? "audio/mpeg" : "text/event-stream",
              "Cache-Control": "no-cache",
            },
          });
        } catch (err) {
          if (request.signal.aborted) return new Response(null, { status: 499 });
          throw err;
        }
      },
    },
  },
});
