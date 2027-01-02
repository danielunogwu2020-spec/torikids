// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface CompleteStoryInput {
  id: string;
  /**
   * @maxItems 3
   */
  answers: number[];
}
export interface CompleteStoryOutput {
  total: number;
  correct: number;
  storiesRead: number;
  newBadge: string | null;
}
/** Records that the story's child finished it, with the answers they chose. */
export function completeStory(input: CompleteStoryInput): Promise<CompleteStoryOutput> {
  const { id, ...rest } = input;
  return api.post<CompleteStoryOutput>(`/api/public/story-quiz/${encodeURIComponent(String(id))}`, rest);
}

export interface CreateChildInput {
  name: string;
  age: number;
  culture?: string;
}
export interface CreateChildOutput {
  id: string;
  name: string;
  age: number;
  culture: string | null;
}
export function createChild(input: CreateChildInput): Promise<CreateChildOutput> {
  return api.post<CreateChildOutput>(`/api/public/children`, input);
}

export interface CreateStoryInput {
  childId: string;
  hero: string;
  setting: string;
  theme: string;
  language?: "english" | "pidgin";
  lengthMinutes?: number;
  narrator?: "alloy" | "shimmer" | "onyx";
}
export interface CreateStoryOutput {
  id: string;
  childId: string;
  title: string;
  hero: string;
  setting: string;
  theme: string;
  minutes: number;
  ready: boolean;
  favorite: boolean;
  createdAt: string;
  moral: string | null;
  narrator: string;
  language: string;
  pages: {
    text: string;
  }[];
  questions: string[];
}
/** Writes a new story for a child. Answers 402 when the plan's stories are used up. */
export function createStory(input: CreateStoryInput): Promise<CreateStoryOutput> {
  return api.post<CreateStoryOutput>(`/api/public/stories`, input);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
/** Deletes the parent's account with every child profile and story. */
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface DeleteChildInput {
  id: string;
}
export interface DeleteChildOutput {
  ok: boolean;
}
/** Deletes a child profile and that child's stories. */
export function deleteChild(input: DeleteChildInput): Promise<DeleteChildOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteChildOutput>(`/api/public/children/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetAccountOutput {
  email: string | null;
  premium: boolean;
  billingInterval: string | null;
  renewsAt: string | null;
  childProfiles: number;
  childProfileLimit: number;
  storiesUsed: number;
  storyLimit: number;
  storyLimitMonthly: boolean;
  owner: boolean;
}
/** The signed-in parent's plan and how much of it is used. */
export function getAccount(): Promise<GetAccountOutput> {
  return api.get<GetAccountOutput>(`/api/public/account`);
}

export interface GetProgressOutput {
  children: {
    childId: string;
    name: string;
    age: number;
    storiesRead: number;
    questionsAnswered: number;
    questionsCorrect: number;
    badges: {
      key: string;
      name: string;
      storiesNeeded: number;
      earned: boolean;
    }[];
  }[];
}
/** Reading progress and growth badges for each child in the caller's family. */
export function getProgress(): Promise<GetProgressOutput> {
  return api.get<GetProgressOutput>(`/api/public/progress`);
}

export interface GetStoryInput {
  id: string;
}
export interface GetStoryOutput {
  id: string;
  childId: string;
  title: string;
  hero: string;
  setting: string;
  theme: string;
  minutes: number;
  ready: boolean;
  favorite: boolean;
  createdAt: string;
  moral: string | null;
  narrator: string;
  language: string;
  pages: {
    text: string;
  }[];
  questions: string[];
}
export function getStory(input: GetStoryInput): Promise<GetStoryOutput> {
  const { id, ...rest } = input;
  return api.get<GetStoryOutput>(`/api/public/stories/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetStoryCoverInput {
  id: string;
}
export interface GetStoryCoverOutput {
  cover: string | null;
}
/** A story's cover as a data URL; painted once on first request, then stored. The phone keeps its own copy. */
export function getStoryCover(input: GetStoryCoverInput): Promise<GetStoryCoverOutput> {
  const { id, ...rest } = input;
  return api.get<GetStoryCoverOutput>(`/api/public/story-cover/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetStoryQuizInput {
  id: string;
}
export interface GetStoryQuizOutput {
  questions: {
    question: string;
    options: string[];
    answer: number;
    storySaid: string;
  }[];
}
/** The three gentle questions about a story. Empty when they could not be written. */
export function getStoryQuiz(input: GetStoryQuizInput): Promise<GetStoryQuizOutput> {
  const { id, ...rest } = input;
  return api.get<GetStoryQuizOutput>(`/api/public/story-quiz/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListAccessAccountsInput {
  search?: string;
}
export interface ListAccessAccountsOutput {
  accounts: {
    id: string;
    email: string | null;
    name: string | null;
    fullAccess: boolean;
  }[];
}
/** Owner only: parent accounts, newest first, with whether each has full access. */
export function listAccessAccounts(input: ListAccessAccountsInput = {}): Promise<ListAccessAccountsOutput> {
  return api.get<ListAccessAccountsOutput>(`/api/public/owner-access` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListChildrenOutput {
  children: {
    id: string;
    name: string;
    age: number;
    culture: string | null;
  }[];
}
export function listChildren(): Promise<ListChildrenOutput> {
  return api.get<ListChildrenOutput>(`/api/public/children`);
}

export interface ListStoriesOutput {
  stories: {
    id: string;
    childId: string;
    title: string;
    hero: string;
    setting: string;
    theme: string;
    minutes: number;
    ready: boolean;
    favorite: boolean;
    createdAt: string;
  }[];
}
/** The parent's stories, newest first, without covers so the shelf loads fast. */
export function listStories(): Promise<ListStoriesOutput> {
  return api.get<ListStoriesOutput>(`/api/public/stories`);
}

export interface NarrateStoryPageInput {
  id: string;
  page: number;
}
export interface NarrateStoryPageOutput {
  audioBase64: string;
  mimeType: string;
}
/** One page of a story read aloud in the story's narrator voice, as base64 MP3. */
export function narrateStoryPage(input: NarrateStoryPageInput): Promise<NarrateStoryPageOutput> {
  const { id, ...rest } = input;
  return api.post<NarrateStoryPageOutput>(`/api/public/story-narration/${encodeURIComponent(String(id))}`, rest);
}

export interface SetAccountAccessInput {
  accountId: string;
  fullAccess: boolean;
}
export interface SetAccountAccessOutput {
  id: string;
  fullAccess: boolean;
}
/** Owner only: gives an account full access, or puts it back on the free tier. */
export function setAccountAccess(input: SetAccountAccessInput): Promise<SetAccountAccessOutput> {
  return api.post<SetAccountAccessOutput>(`/api/public/owner-access`, input);
}
