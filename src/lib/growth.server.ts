import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { badgesFor, newBadge, normalizeQuiz, scoreAnswers, type QuizQuestion } from "./growth";
import { writeQuiz } from "./quiz.server";

type Client = SupabaseClient<Database>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A story's three questions, written on first request for stories saved before Read & Grow. Null when the story is not the caller's. */
export async function loadQuiz(supabase: Client, storyId: string): Promise<{ childId: string; quiz: QuizQuestion[] } | null> {
  if (!UUID.test(storyId)) return null;
  const { data: story, error } = await supabase
    .from("stories")
    .select("id, child_id, title, language, pages, quiz, status")
    .eq("id", storyId)
    .maybeSingle();
  if (error) throw error;
  if (!story) return null;
  let quiz = normalizeQuiz(story.quiz);
  if (quiz.length === 0 && story.status === "ready") {
    const text = Array.isArray(story.pages)
      ? story.pages
          .map((page) => (page && typeof page === "object" && !Array.isArray(page) && typeof page["text"] === "string" ? page["text"] : ""))
          .join("\n\n")
      : "";
    if (text.trim()) {
      const { data: child } = await supabase.from("children").select("age").eq("id", story.child_id).maybeSingle();
      quiz = await writeQuiz({ title: story.title, text, language: story.language, age: child?.age ?? 6 });
      if (quiz.length > 0) {
        await supabase.from("stories").update({ quiz: JSON.parse(JSON.stringify(quiz)) }).eq("id", story.id);
      }
    }
  }
  return { childId: story.child_id, quiz };
}

async function storiesReadBy(supabase: Client, childId: string): Promise<number> {
  const { data, error } = await supabase.from("child_progress").select("stories_read").eq("child_id", childId).maybeSingle();
  if (error) throw error;
  return data?.stories_read ?? 0;
}

/** Records that a child finished a story and how the questions went. Reading a story again keeps the best result. */
export async function recordCompletion(supabase: Client, userId: string, storyId: string, answers: number[]) {
  const loaded = await loadQuiz(supabase, storyId);
  if (!loaded) return null;
  const { total, correct } = scoreAnswers(loaded.quiz, answers);
  const before = await storiesReadBy(supabase, loaded.childId);
  const { data: existing, error: readError } = await supabase
    .from("reading_progress")
    .select("id, questions_total, questions_correct")
    .eq("child_id", loaded.childId)
    .eq("story_id", storyId)
    .maybeSingle();
  if (readError) throw readError;
  if (!existing) {
    const { error } = await supabase
      .from("reading_progress")
      .insert({ parent_id: userId, child_id: loaded.childId, story_id: storyId, questions_total: total, questions_correct: correct });
    if (error) throw error;
  } else if (correct > existing.questions_correct || total > existing.questions_total) {
    const { error } = await supabase
      .from("reading_progress")
      .update({
        questions_total: Math.max(total, existing.questions_total),
        questions_correct: Math.max(correct, existing.questions_correct),
      })
      .eq("id", existing.id);
    if (error) throw error;
  }
  const storiesRead = existing ? before : before + 1;
  return { total, correct, storiesRead, newBadge: newBadge(before, storiesRead) };
}

/** Every child of the signed-in parent with what they have read so far. Row-level security keeps it to this family. */
export async function loadProgress(supabase: Client) {
  const [children, progress] = await Promise.all([
    supabase.from("children").select("id, name, age").order("created_at", { ascending: true }).order("id", { ascending: true }),
    supabase.from("child_progress").select("child_id, stories_read, questions_answered, questions_correct"),
  ]);
  if (children.error) throw children.error;
  if (progress.error) throw progress.error;
  return children.data.map((child) => {
    const row = progress.data.find((entry) => entry.child_id === child.id);
    const storiesRead = row?.stories_read ?? 0;
    return {
      childId: child.id,
      name: child.name,
      age: child.age,
      storiesRead,
      questionsAnswered: row?.questions_answered ?? 0,
      questionsCorrect: row?.questions_correct ?? 0,
      badges: badgesFor(storiesRead).map((badge) => ({ ...badge })),
    };
  });
}
