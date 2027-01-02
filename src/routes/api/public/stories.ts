import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { STORY_COLUMNS, STORY_SUMMARY_COLUMNS, Story, StorySummary, toStory, toStorySummary } from "@/lib/api-schemas/torikids";
import { canCreateStory } from "@/lib/plan-limits";
import { loadPlanState } from "@/lib/plan.server";

export const Route = createFileRoute("/api/public/stories")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listStories",
        summary: "The parent's stories, newest first, without covers so the shelf loads fast.",
        output: z.object({ stories: z.array(StorySummary) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("stories")
            .select(STORY_SUMMARY_COLUMNS)
            .neq("status", "failed")
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(60);
          if (error) throw error;
          return { stories: data.map(toStorySummary) };
        },
      }),
      apiPost({
        name: "createStory",
        summary: "Writes a new story for a child. Answers 402 when the plan's stories are used up.",
        input: z.object({
          childId: z.uuid(),
          hero: z.string().trim().min(1).max(60),
          setting: z.string().trim().min(1).max(60),
          theme: z.string().trim().min(1).max(60),
          language: z.enum(["english", "pidgin"]).default("english"),
          lengthMinutes: z.number().int().min(3).max(15).default(5),
          narrator: z.enum(["alloy", "shimmer", "onyx"]).default("alloy"),
        }),
        output: Story,
        handler: async ({ input, supabase, userId }) => {
          const state = await loadPlanState(supabase, userId);
          if (!canCreateStory(state.plan, state.storiesUsed)) {
            throw apiError(402, "Your plan's stories are used up");
          }
          const { data: child, error: childError } = await supabase
            .from("children")
            .select("id, name, age, culture, interests, memory_note")
            .eq("id", input.childId)
            .maybeSingle();
          if (childError) throw childError;
          if (!child) throw apiError(404, "Child profile not found");

          const { data: row, error: insertError } = await supabase
            .from("stories")
            .insert({
              child_id: child.id,
              parent_id: userId,
              hero: input.hero,
              setting: input.setting,
              theme: input.theme,
              length_minutes: input.lengthMinutes,
              narrator: input.narrator,
              language: input.language,
              status: "generating",
            })
            .select("id")
            .single();
          if (insertError) throw insertError;

          const { generateStoryText } = await import("@/lib/stories.server");
          try {
            const story = await generateStoryText({
              childName: child.name,
              age: child.age,
              hero: input.hero,
              setting: input.setting,
              theme: input.theme,
              language: input.language,
              lengthMinutes: input.lengthMinutes,
              interests: child.interests ?? [],
              memory: child.memory_note,
              culture: child.culture,
            });
            await supabase
              .from("children")
              .update({
                memory_note: `${child.name} recently went on an adventure titled "${story.title}" set in ${input.setting} with ${input.hero}. Moral: ${story.moral}`,
              })
              .eq("id", child.id);
            // The cover is painted on first request (getStoryCover), so the story is ready to hear sooner.
            const { data: updated, error: updateError } = await supabase
              .from("stories")
              .update({
                title: story.title,
                moral: story.moral,
                pages: JSON.parse(JSON.stringify(story.pages)),
                activities: [],
                discussion_questions: JSON.parse(JSON.stringify(story.discussion_questions ?? [])),
                ambient_kind: story.ambient_kind ?? null,
                quiz: JSON.parse(JSON.stringify(story.quiz)),
                status: "ready",
              })
              .eq("id", row.id)
              .select(STORY_COLUMNS)
              .single();
            if (updateError) throw updateError;
            return toStory(updated);
          } catch (error) {
            await supabase
              .from("stories")
              .update({ status: "failed", error_message: error instanceof Error ? error.message : "Unknown error" })
              .eq("id", row.id);
            throw error;
          }
        },
      }),
    ),
  },
});
