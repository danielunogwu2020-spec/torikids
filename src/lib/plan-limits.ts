// The plan rules, shared by the phone API. Pure, so they are tested in src/test/plan-limits.test.ts.

export type PlanName = "free" | "premium";

export const PLAN_LIMITS = {
  // Free: 1 child profile and 3 stories in total, standard narration.
  free: { childProfiles: 1, stories: 3, storiesPerMonth: false },
  // Premium: up to 3 child profiles and 30 stories each calendar month.
  premium: { childProfiles: 3, stories: 30, storiesPerMonth: true },
} as const;

export interface SubscriptionRecord {
  plan: string;
  status: string;
  current_period_end: string | null;
}

/** Premium only while the record says premium, is active, and its paid period has not run out. */
export function planFor(sub: SubscriptionRecord | null | undefined, now: Date): PlanName {
  if (!sub || sub.plan !== "premium" || sub.status !== "active") return "free";
  if (sub.current_period_end && new Date(sub.current_period_end).getTime() < now.getTime()) return "free";
  return "premium";
}

export function canAddChild(plan: PlanName, existingProfiles: number): boolean {
  return existingProfiles < PLAN_LIMITS[plan].childProfiles;
}

/** `storiesUsed` is the total so far on free, and this calendar month's count on premium. */
export function canCreateStory(plan: PlanName, storiesUsed: number): boolean {
  return storiesUsed < PLAN_LIMITS[plan].stories;
}

/** First instant of the calendar month (UTC) that premium story counts start from. */
export function monthStart(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

/** What an owner's one tap stores: full access with no end date, or back to the free tier. */
export function accessRecord(fullAccess: boolean) {
  return {
    plan: fullAccess ? "premium" : "free",
    status: "active",
    billing_interval: null,
    current_period_end: null,
  } as const;
}
