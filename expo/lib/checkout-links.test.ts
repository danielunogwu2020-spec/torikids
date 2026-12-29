import { expect, test } from "bun:test";

import { isLinkSet } from "./checkout-links";

test("a placeholder checkout link is never opened", () => {
  expect(isLinkSet("REPLACE_WITH_MONTHLY_CHECKOUT_LINK")).toBe(false);
  expect(isLinkSet("http://example.com/pay")).toBe(false);
  expect(isLinkSet("https://pay.example.com/torikids-monthly")).toBe(true);
});
