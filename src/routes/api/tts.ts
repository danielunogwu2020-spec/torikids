import { createFileRoute } from "@tanstack/react-router";

// Streaming TTS proxy — client POSTs { text, voice } and receives SSE audio deltas.
export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });
        const body = (await request.json()) as { text?: string; voice?: string };
        if (!body.text) return new Response("Missing text", { status: 400 });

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
            stream_format: "sse",
            response_format: "pcm",
            instructions:
              "Speak in a warm, gentle bedtime storytelling voice. Slow, calming pace with expressive pauses. Feels like a loving grandparent reading to a child at bedtime.",
          }),
        });
        if (!upstream.ok || !upstream.body) {
          const t = await upstream.text().catch(() => "");
          return new Response(t || "TTS failed", { status: upstream.status });
        }
        return new Response(upstream.body, {
          headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
        });
      },
    },
  },
});
