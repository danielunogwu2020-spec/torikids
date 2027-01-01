import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { isOwner, listAccessAccounts, setAccountAccess } from "./owner-access.server";
import { loadPlanState } from "./plan.server";

/** The signed-in parent's plan and whether they are an owner. */
export const getMyAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [plan, owner] = await Promise.all([
      loadPlanState(context.supabase, context.userId),
      isOwner(context.supabase, context.userId),
    ]);
    return { premium: plan.plan === "premium", owner };
  });

export const listAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ search: z.string().trim().max(80).optional() }).parse(raw))
  .handler(async ({ context, data }) => {
    if (!(await isOwner(context.supabase, context.userId))) throw new Error("Only the owner can do this");
    return listAccessAccounts(context.supabase, data.search);
  });

export const setAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ accountId: z.string().uuid(), fullAccess: z.boolean() }).parse(raw))
  .handler(async ({ context, data }) => {
    if (!(await isOwner(context.supabase, context.userId))) throw new Error("Only the owner can do this");
    if (!(await setAccountAccess(context.supabase, data.accountId, data.fullAccess))) throw new Error("Account not found");
    return { id: data.accountId, fullAccess: data.fullAccess };
  });
