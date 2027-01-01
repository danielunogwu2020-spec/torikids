import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { accessRecord, planFor } from "./plan-limits";

type Client = SupabaseClient<Database>;

export interface AccessAccountRow {
  id: string;
  email: string | null;
  name: string | null;
  fullAccess: boolean;
}

// Checked with the caller's own client. The database policies enforce the same rule on every read and write below.
export async function isOwner(supabase: Client, userId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw error;
  return data === true;
}

/** Parent accounts, newest first (up to 100), with whether each has full access. Call only for an owner. */
export async function listAccessAccounts(supabase: Client, search?: string): Promise<AccessAccountRow[]> {
  let query = supabase
    .from("profiles")
    .select("id, email, display_name")
    .order("created_at", { ascending: false })
    .order("id", { ascending: true })
    .limit(100);
  // Letters, digits and the few signs an email or a name holds; the rest would break the filter.
  const term = search?.replace(/[^\p{L}\p{N}@._+\- ]/gu, "");
  if (term) query = query.or(`email.ilike.%${term}%,display_name.ilike.%${term}%`);
  const { data: profiles, error } = await query;
  if (error) throw error;

  const ids = profiles.map((profile) => profile.id);
  const { data: subs, error: subError } = ids.length
    ? await supabase.from("subscriptions").select("user_id, plan, status, current_period_end").in("user_id", ids)
    : { data: [], error: null };
  if (subError) throw subError;
  const now = new Date();
  const full = new Set(subs.filter((sub) => planFor(sub, now) === "premium").map((sub) => sub.user_id));

  return profiles.map((profile) => ({
    id: profile.id,
    email: profile.email,
    name: profile.display_name,
    fullAccess: full.has(profile.id),
  }));
}

/** Gives an account full access or puts it back on free. False when the account does not exist. Call only for an owner. */
export async function setAccountAccess(supabase: Client, accountId: string, fullAccess: boolean): Promise<boolean> {
  const { data: profile, error: profileError } = await supabase.from("profiles").select("id").eq("id", accountId).maybeSingle();
  if (profileError) throw profileError;
  if (!profile) return false;
  const { error } = await supabase
    .from("subscriptions")
    .upsert({ user_id: accountId, ...accessRecord(fullAccess), updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw error;
  return true;
}
