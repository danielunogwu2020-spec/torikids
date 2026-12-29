import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { PLAN_LIMITS, monthStart, planFor, type PlanName } from "./plan-limits";

export interface PlanState {
  plan: PlanName;
  billingInterval: string | null;
  renewsAt: string | null;
  childProfiles: number;
  storiesUsed: number;
}

/** The caller's plan and how much of it is used, read as the caller so row-level security applies. */
export async function loadPlanState(
  supabase: SupabaseClient<Database>,
  userId: string,
  now: Date = new Date(),
): Promise<PlanState> {
  const { data: sub, error: subError } = await supabase
    .from("subscriptions")
    .select("plan, status, billing_interval, current_period_end")
    .eq("user_id", userId)
    .maybeSingle();
  if (subError) throw subError;
  const plan = planFor(sub, now);

  const { count: childProfiles, error: childError } = await supabase
    .from("children")
    .select("id", { count: "exact", head: true })
    .eq("parent_id", userId);
  if (childError) throw childError;

  let stories = supabase
    .from("stories")
    .select("id", { count: "exact", head: true })
    .eq("parent_id", userId)
    .neq("status", "failed");
  if (PLAN_LIMITS[plan].storiesPerMonth) stories = stories.gte("created_at", monthStart(now).toISOString());
  const { count: storiesUsed, error: storyError } = await stories;
  if (storyError) throw storyError;

  return {
    plan,
    billingInterval: plan === "premium" ? (sub?.billing_interval ?? null) : null,
    renewsAt: plan === "premium" ? (sub?.current_period_end ?? null) : null,
    childProfiles: childProfiles ?? 0,
    storiesUsed: storiesUsed ?? 0,
  };
}
