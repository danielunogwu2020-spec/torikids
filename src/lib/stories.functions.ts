import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GenerateInput = z.object({
  childId: z.string().uuid(),
  hero: z.string().min(1).max(60),
  setting: z.string().min(1).max(60),
  theme: z.string().min(1).max(60),
  lengthMinutes: z.number().int().min(3).max(15),
  narrator: z.string().min(1).max(40),
});

interface StoryPage {
  text: string;
  scene: string;
}
interface StoryActivity {
  title: string;
  description: string;
}
interface StoryPayload {
  title: string;
  moral: string;
  pages: StoryPage[];
  cover_prompt: string;
  activities: StoryActivity[];
  ambient_kind: string;
}

const GATEWAY = "https://ai.gateway.lovable.dev/v1";

async function generateStoryText(input: {
  childName: string;
  age: number;
  hero: string;
  setting: string;
  theme: string;
  lengthMinutes: number;
  interests: string[];
  memory: string | null;
}): Promise<StoryPayload> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");

  const targetWords = input.lengthMinutes * 120; // ~120 wpm read-aloud
  const pageCount = Math.max(5, Math.min(10, Math.round(input.lengthMinutes * 1.2)));
  const readingLevel =
    input.age <= 4
      ? "very simple sentences, 5-8 words, ages 3-4"
      : input.age <= 6
        ? "short simple sentences, ages 5-6"
        : input.age <= 9
          ? "clear vivid sentences, ages 7-9"
          : "richer sentences with some vocabulary stretch, ages 10-12";

  const system = `You are DreamNest's Storyteller — a master of gentle, magical bedtime stories for children.

CRITICAL SAFETY RULES (must never break):
- No violence, weapons, fear, gore, death, romance, politics, religious doctrine, adult topics, bullying, or bias.
- No scary monsters, no darkness that feels threatening, no danger without a kind resolution.
- Body-positive, inclusive, respectful of every culture.

WRITING RULES:
- Reading level: ${readingLevel}.
- Warm, calming, cinematic. Descriptive but soft.
- Follow this emotional rhythm across the pages: wonder → curiosity → gentle problem → adventure → discovery → kindness → victory → reflection → sleep. The LAST page must be calm and drowsy — perfect for falling asleep.
- Weave in ONE gentle life lesson connected to the chosen theme. Never preachy.
- Include the child's name naturally as a friend or the hero.

OUTPUT: strict JSON matching this shape (no markdown, no prose outside JSON):
{
  "title": "string, 2-6 words, evocative",
  "moral": "one short kind sentence",
  "cover_prompt": "a vivid single-image illustration prompt for the story cover (painterly children's book illustration, warm midnight palette, no text in image, describe scene + mood + characters)",
  "pages": [ { "text": "the narration for this page", "scene": "one-sentence visual description" } ]
}
Aim for ~${targetWords} words total across ${pageCount} pages.`;

  const user = `Write tonight's story for ${input.childName} (age ${input.age}).
Hero: ${input.hero}
Setting: ${input.setting}
Adventure theme: ${input.theme}
${input.interests.length ? `Child's interests: ${input.interests.join(", ")}` : ""}
${input.memory ? `Optional continuity from a previous story (weave in gently if it fits, otherwise ignore): ${input.memory}` : ""}`;

  const res = await fetch(`${GATEWAY}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Story text generation failed [${res.status}]: ${t}`);
  }
  const json = (await res.json()) as { choices: { message: { content: string } }[] };
  const raw = json.choices?.[0]?.message?.content ?? "{}";
  let parsed: StoryPayload;
  try {
    parsed = JSON.parse(raw) as StoryPayload;
  } catch {
    throw new Error("Story JSON parse failed");
  }
  if (!parsed.pages?.length) throw new Error("Story returned no pages");
  return parsed;
}

async function generateCoverDataUrl(prompt: string): Promise<string | null> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`${GATEWAY}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [
          {
            role: "user",
            content: `Painterly children's storybook cover illustration. Warm midnight palette, deep indigo sky, moonlit cream, warm gold and firefly amber accents. Studio Ghibli meets Beatrix Potter. Square. No text, no letters. Scene: ${prompt}`,
          },
        ],
        modalities: ["image", "text"],
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices: { message: { images?: { image_url: { url: string } }[] } }[];
    };
    const url = json.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;
    return url;
  } catch {
    return null;
  }
}

export const generateStory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => GenerateInput.parse(raw))
  .handler(async ({ context, data }) => {
    // Look up child
    const { data: child, error: childErr } = await context.supabase
      .from("children")
      .select("*")
      .eq("id", data.childId)
      .single();
    if (childErr || !child) throw new Error("Child not found");

    // Insert placeholder row
    const { data: row, error: insErr } = await context.supabase
      .from("stories")
      .insert({
        child_id: child.id,
        parent_id: context.userId,
        hero: data.hero,
        setting: data.setting,
        theme: data.theme,
        length_minutes: data.lengthMinutes,
        narrator: data.narrator,
        status: "generating",
      })
      .select()
      .single();
    if (insErr || !row) throw new Error(insErr?.message || "Insert failed");

    try {
      const story = await generateStoryText({
        childName: child.name,
        age: child.age,
        hero: data.hero,
        setting: data.setting,
        theme: data.theme,
        lengthMinutes: data.lengthMinutes,
        interests: child.interests ?? [],
        memory: child.memory_note,
      });

      const cover = await generateCoverDataUrl(story.cover_prompt);

      // Update memory note (2-sentence seed for next time)
      const nextMemory = `${child.name} recently went on an adventure titled "${story.title}" set in ${data.setting} with ${data.hero}. Moral: ${story.moral}`;

      await context.supabase
        .from("children")
        .update({ memory_note: nextMemory })
        .eq("id", child.id);

      const { data: updated, error: updErr } = await context.supabase
        .from("stories")
        .update({
          title: story.title,
          moral: story.moral,
          pages: JSON.parse(JSON.stringify(story.pages)),
          cover_url: cover,
          status: "ready",
        })
        .eq("id", row.id)
        .select()
        .single();
      if (updErr) throw new Error(updErr.message);
      return updated;
    } catch (err) {
      await context.supabase
        .from("stories")
        .update({ status: "failed", error_message: (err as Error).message })
        .eq("id", row.id);
      throw err;
    }
  });

export const listStories = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z.object({ childId: z.string().uuid().optional() }).parse(raw ?? {}),
  )
  .handler(async ({ context, data }) => {
    let q = context.supabase
      .from("stories")
      .select("id,title,hero,setting,theme,cover_url,is_favorite,status,last_read_at,created_at,child_id")
      .order("created_at", { ascending: false })
      .limit(60);
    if (data.childId) q = q.eq("child_id", data.childId);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const getStory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("stories")
      .select("*")
      .eq("id", data.id)
      .single();
    if (error) throw new Error(error.message);
    // Best-effort last_read_at update
    await context.supabase
      .from("stories")
      .update({ last_read_at: new Date().toISOString() })
      .eq("id", data.id);
    return row;
  });

export const toggleFavorite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z.object({ id: z.string().uuid(), value: z.boolean() }).parse(raw),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("stories")
      .update({ is_favorite: data.value })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
