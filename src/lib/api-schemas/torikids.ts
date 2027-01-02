import { z } from "zod/v4";

export const Child = z.object({
  id: z.uuid(),
  name: z.string(),
  age: z.number(),
  culture: z.string().nullable(),
});

export const StorySummary = z.object({
  id: z.uuid(),
  childId: z.uuid(),
  title: z.string(),
  hero: z.string(),
  setting: z.string(),
  theme: z.string(),
  minutes: z.number(),
  ready: z.boolean(),
  favorite: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const Story = StorySummary.extend({
  moral: z.string().nullable(),
  narrator: z.string(),
  language: z.string(),
  pages: z.array(z.object({ text: z.string() })),
  questions: z.array(z.string()),
});

export const Account = z.object({
  email: z.string().nullable(),
  premium: z.boolean(),
  billingInterval: z.string().nullable(),
  renewsAt: z.iso.datetime({ offset: true }).nullable(),
  childProfiles: z.number(),
  childProfileLimit: z.number(),
  storiesUsed: z.number(),
  storyLimit: z.number(),
  // True when the story limit resets every calendar month (premium); false when it is a total (free).
  storyLimitMonthly: z.boolean(),
  // True for the app's owners, who can give or remove full access for any account.
  owner: z.boolean(),
});

/** One parent account as the owner sees it on the access screen. */
export const AccessAccount = z.object({
  id: z.uuid(),
  email: z.string().nullable(),
  name: z.string().nullable(),
  fullAccess: z.boolean(),
});

interface ChildRow {
  id: string;
  name: string;
  age: number;
  culture: string | null;
}
export const toChild = (row: ChildRow) => ({ id: row.id, name: row.name, age: row.age, culture: row.culture });

interface StorySummaryRow {
  id: string;
  child_id: string;
  title: string;
  hero: string;
  setting: string;
  theme: string;
  length_minutes: number;
  status: string;
  is_favorite: boolean;
  created_at: string;
}
export const STORY_SUMMARY_COLUMNS =
  "id, child_id, title, hero, setting, theme, length_minutes, status, is_favorite, created_at" as const;
export const toStorySummary = (row: StorySummaryRow) => ({
  id: row.id,
  childId: row.child_id,
  title: row.title,
  hero: row.hero,
  setting: row.setting,
  theme: row.theme,
  minutes: row.length_minutes,
  ready: row.status === "ready",
  favorite: row.is_favorite,
  createdAt: new Date(row.created_at).toISOString(),
});

interface StoryRow extends StorySummaryRow {
  moral: string | null;
  narrator: string;
  language: string;
  pages: unknown;
  discussion_questions: unknown;
}
export const STORY_COLUMNS = `${STORY_SUMMARY_COLUMNS}, moral, narrator, language, pages, discussion_questions` as const;
export const toStory = (row: StoryRow) => ({
  ...toStorySummary(row),
  moral: row.moral,
  narrator: row.narrator,
  language: row.language,
  pages: Array.isArray(row.pages)
    ? row.pages.flatMap((page) =>
        page && typeof page === "object" && typeof (page as { text?: unknown }).text === "string"
          ? [{ text: (page as { text: string }).text }]
          : [],
      )
    : [],
  questions: Array.isArray(row.discussion_questions)
    ? row.discussion_questions.filter((q): q is string => typeof q === "string")
    : [],
});

/** One gentle after-story question. */
export const QuizQuestion = z.object({
  question: z.string(),
  options: z.array(z.string()),
  // Position of the answer the story gives.
  answer: z.number(),
  // A kind reminder that starts with "The story said".
  storySaid: z.string(),
});

export const StoryCompletion = z.object({
  total: z.number(),
  correct: z.number(),
  storiesRead: z.number(),
  // Name of the growth badge this story earned, when it earned one.
  newBadge: z.string().nullable(),
});

export const ChildProgress = z.object({
  childId: z.uuid(),
  name: z.string(),
  age: z.number(),
  storiesRead: z.number(),
  questionsAnswered: z.number(),
  questionsCorrect: z.number(),
  badges: z.array(z.object({ key: z.string(), name: z.string(), storiesNeeded: z.number(), earned: z.boolean() })),
});
