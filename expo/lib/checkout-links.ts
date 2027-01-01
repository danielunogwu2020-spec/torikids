// Replace these with the links from your payment provider. Until a link starts with https://, the app says
// checkout is not connected instead of opening anything. Prices here are display text only.
//
// Premium itself is never switched on by the app: the plan is read from the backend's subscription record,
// which your payment provider's confirmation should update.

export const PLANS = {
  monthly: {
    label: "Monthly",
    price: "₦2,500",
    per: "a month",
    note: "Cancel any time",
    checkoutUrl: "REPLACE_WITH_MONTHLY_CHECKOUT_LINK",
  },
  annual: {
    label: "Annual",
    price: "₦24,000",
    per: "a year",
    note: "Save 20%",
    checkoutUrl: "REPLACE_WITH_ANNUAL_CHECKOUT_LINK",
  },
} as const;

export type PlanChoice = keyof typeof PLANS;

// Where a subscriber changes or cancels their plan (your provider's customer portal).
export const MANAGE_PLAN_URL: string = "REPLACE_WITH_MANAGE_PLAN_LINK";

export function isLinkSet(url: string): boolean {
  return /^https:\/\//.test(url);
}

// Shown on the Premium page when a plan has no checkout link of its own: how a parent pays today.
export const PAY_HELP = {
  contactName: "Daniel",
  phoneLabel: "+234 07030073782",
  phoneUrl: "tel:+2347030073782",
  payUrl: "https://selar.com/109815s817",
} as const;
