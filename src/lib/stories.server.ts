import { normalizeQuiz, type QuizQuestion } from "./growth";
import { QUIZ_RULES } from "./quiz.server";

interface StoryPage {
  text: string;
  scene: string;
}

export interface StoryPayload {
  title: string;
  moral: string;
  pages: StoryPage[];
  cover_prompt: string;
  discussion_questions: string[];
  ambient_kind: string;
  quiz: QuizQuestion[];
}

const GATEWAY = "https://ai.gateway.lovable.dev/v1";

export async function generateStoryText(input: {
  childName: string;
  age: number;
  hero: string;
  setting: string;
  theme: string;
  language: "english" | "pidgin";
  lengthMinutes: number;
  interests: string[];
  memory: string | null;
  culture?: string | null;
}): Promise<StoryPayload> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");

  const targetWords = input.lengthMinutes * 115;
  const pageCount = Math.max(5, Math.min(10, Math.round(input.lengthMinutes * 1.2)));
  const readingLevel =
    input.age <= 4
      ? "very simple sentences, 5-8 words, ages 3-4"
      : input.age <= 6
        ? "short simple sentences, ages 5-6"
        : input.age <= 9
          ? "clear vivid sentences, ages 7-9"
          : "richer sentences with some vocabulary stretch, ages 10-12";
  const languageRule =
    input.language === "pidgin"
      ? "Use gentle Nigerian Pidgin that is child-safe and easy for parents to read aloud. Keep it warm, clear, and not too slang-heavy."
      : "Use warm, natural English with light Nigerian/African flavour in names, food, places, textures, and family moments.";

  const system = `You are ToriKids' Storyteller — a master of gentle, meaningful bedtime stories for African children and families. Nori, a tiny magical firefly companion, MAY appear briefly as a small guide (never as the hero, never dominating the story).

CRITICAL SAFETY RULES (must never break):
- No violence, weapons, fear, gore, death, romance, politics, religious doctrine, adult topics, bullying, or bias.
- No scary monsters, no darkness that feels threatening, no danger without a kind resolution.
- Body-positive, inclusive, respectful of every culture and family shape.

TORIKIDS VOICE:
- African-first, with a Nigerian heart: warm compounds, verandas, gardens, markets, aunties/uncles, grandparents, rain on zinc roofs, jollof aroma, mango trees, talking drums, danfo colours, harmattan, village paths, city neighbourhoods, and folktale wonder when it fits.
- Keep it globally understandable. Do not stereotype Africa or make it generic safari content.
- ${languageRule}

WRITING RULES:
- Reading level: ${readingLevel}.
- Warm, calming, cinematic — descriptive but soft. Use vivid sensory details so it feels real and charming, not generic.
- Ground the story in a small, believable emotional truth the child might face: feeling shy, sharing, patience, curiosity, missing someone, being brave about a small thing, apologising, or helping at home.
- Follow this rhythm: wonder → curiosity → gentle problem → adventure → discovery → kindness → victory → reflection → sleep. The LAST page must be calm and drowsy.
- Weave in ONE clear, meaningful life lesson tied to the theme. Show it through what characters DO, never lecture.
- Include the child's name naturally as a friend or the hero.
- Give the hero a small, specific choice or act of kindness that resolves the problem.

DISCUSSION QUESTIONS:
- After the story, provide exactly THREE open-ended parent-child discussion questions.
- No tasks, worksheets, gamification, rewards, coins, streaks, purchases, or revenue features.

READ & GROW QUESTIONS:
${QUIZ_RULES}

AMBIENT SOUND:
- Choose one matching soundscape key: "forest", "ocean", "space", "castle", "village", "sky", "desert", "night".

OUTPUT: strict JSON matching this shape (no markdown, no prose outside JSON):
{
  "title": "string, 2-6 words, evocative",
  "moral": "one short kind sentence — the lesson stated softly",
  "ambient_kind": "one of: forest|ocean|space|castle|village|sky|desert|night",
  "cover_prompt": "a vivid single-image illustration prompt for the story cover (painterly children's book illustration, forest green, warm amber, cream, Nigerian/African details where fitting, no text in image, describe scene + mood + characters)",
  "pages": [ { "text": "the narration for this page", "scene": "one-sentence visual description" } ],
  "discussion_questions": ["question 1", "question 2", "question 3"],
  "quiz": [ { "question": "string", "options": ["choice", "choice", "choice"], "answer": 0, "story_said": "The story said ..." } ]
}
Aim for ~${targetWords} words total across ${pageCount} pages.`;

  const user = `Write tonight's story for ${input.childName} (age ${input.age}).
Hero: ${input.hero}
Setting: ${input.setting}
Adventure theme / lesson: ${input.theme}
Language: ${input.language === "pidgin" ? "Nigerian Pidgin" : "English"}
${input.culture ? `Child's culture / heritage (reflect it warmly in names, food, greetings and places): ${input.culture}\n` : ""}${input.interests.length ? `Child's interests: ${input.interests.join(", ")}` : ""}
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
  return {
    ...parsed,
    discussion_questions: (parsed.discussion_questions ?? []).slice(0, 3),
    quiz: normalizeQuiz(parsed.quiz),
  };
}

export async function generateCoverDataUrl(prompt: string): Promise<string | null> {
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
            content: `Painterly children's storybook cover illustration. Forest green, warm amber, cream, firefly glow, African/Nigerian bedtime warmth where fitting. No text, no letters. Square. Scene: ${prompt}`,
          },
        ],
        modalities: ["image", "text"],
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices: { message: { images?: { image_url: { url: string } }[] } }[];
    };
    return json.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;
  } catch {
    return null;
  }
}