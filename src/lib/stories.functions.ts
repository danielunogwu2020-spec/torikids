import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateCoverDataUrl, generateStoryText } from "./stories.server";

const GenerateInput = z.object({
  childId: z.string().uuid(),
  hero: z.string().min(1).max(60),
  setting: z.string().min(1).max(60),
  theme: z.string().min(1).max(60),
  language: z.enum(["english", "pidgin"]).default("english"),
  lengthMinutes: z.number().int().min(3).max(15),
  narrator: z.string().min(1).max(40),
});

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
        language: data.language,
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
        language: data.language,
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
          activities: [],
          discussion_questions: JSON.parse(JSON.stringify(story.discussion_questions ?? [])),
          ambient_kind: story.ambient_kind ?? null,
          quiz: JSON.parse(JSON.stringify(story.quiz)),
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
