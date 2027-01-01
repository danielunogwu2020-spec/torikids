// What the website's Premium page shows. The phone app keeps its own copy in expo/lib/checkout-links.ts: change both together.

export const PREMIUM_BENEFITS = [
  "Up to 3 child profiles",
  "30 new stories every month",
  "Stories narrated in your own voice",
  "Offline downloads for saved stories",
  "Printable PDF storybooks",
] as const;

export const PREMIUM_PLANS = [
  { key: "annual", label: "Annual", price: "₦24,000", per: "a year", note: "Save 20%" },
  { key: "monthly", label: "Monthly", price: "₦2,500", per: "a month", note: "Cancel any time" },
] as const;

export const PAY_HELP = {
  contactName: "Daniel",
  phoneLabel: "+234 07030073782",
  phoneUrl: "tel:+2347030073782",
  payUrl: "https://selar.com/109815s817",
} as const;
