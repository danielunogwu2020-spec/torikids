import type { SFSymbol } from "expo-symbols";

// The same story choices as the ToriKids web app.
export const HEROES = ["Me", "My sister", "Grandma's helper", "Talking drummer", "Lion", "Elephant", "Clever parrot", "Kind superhero", "Market explorer"];

export const SETTINGS = ["Everyday Nigeria", "African folktale forest", "Busy market morning", "Rainy compound", "Moonlight village", "Lagos lagoon", "African space adventure", "Harmattan desert path"];

export const THEMES: { label: string; icon: SFSymbol }[] = [
  { label: "Friendship", icon: "person.2" },
  { label: "Kindness", icon: "heart" },
  { label: "Respect", icon: "hand.thumbsup" },
  { label: "Patience", icon: "hourglass" },
  { label: "Courage", icon: "shield" },
  { label: "Helping others", icon: "gift" },
  { label: "Saying sorry", icon: "bubble" },
  { label: "Learning from elders", icon: "book" },
  { label: "Gentle wonder", icon: "sparkles" },
];

export const CULTURES = ["Yoruba", "Igbo", "Hausa", "Edo", "Ijaw", "Tiv", "Efik", "Ghanaian", "Kenyan", "South African"];

export const NARRATORS = [
  { value: "alloy", label: "Storyteller" },
  { value: "shimmer", label: "Grandma" },
  { value: "onyx", label: "Grandpa" },
] as const;

export type NarratorVoice = (typeof NARRATORS)[number]["value"];
