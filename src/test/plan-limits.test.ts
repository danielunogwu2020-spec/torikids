import { describe, expect, it } from "vitest";

import { accessRecord, canAddChild, canCreateStory, monthStart, planFor } from "@/lib/plan-limits";

const now = new Date("2026-12-29T10:00:00Z");

describe("plan rules", () => {
  it("free allows 1 child profile", () => {
    expect(canAddChild("free", 0)).toBe(true);
    expect(canAddChild("free", 1)).toBe(false);
  });

  it("free allows 3 stories, then the paywall", () => {
    expect(canCreateStory("free", 2)).toBe(true);
    expect(canCreateStory("free", 3)).toBe(false);
  });

  it("premium allows up to 3 child profiles", () => {
    expect(canAddChild("premium", 2)).toBe(true);
    expect(canAddChild("premium", 3)).toBe(false);
  });

  it("premium allows 30 stories a month", () => {
    expect(canCreateStory("premium", 29)).toBe(true);
    expect(canCreateStory("premium", 30)).toBe(false);
    expect(monthStart(now).toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("premium needs an active, unexpired record", () => {
    expect(planFor(null, now)).toBe("free");
    expect(planFor({ plan: "premium", status: "active", current_period_end: "2027-01-10T00:00:00Z" }, now)).toBe("premium");
    expect(planFor({ plan: "premium", status: "active", current_period_end: "2026-12-01T00:00:00Z" }, now)).toBe("free");
    expect(planFor({ plan: "premium", status: "canceled", current_period_end: "2027-01-10T00:00:00Z" }, now)).toBe("free");
  });
});

describe("owner-granted access", () => {
  it("granting gives premium with no end date", () => {
    expect(planFor(accessRecord(true), now)).toBe("premium");
    expect(accessRecord(true).current_period_end).toBeNull();
  });

  it("removing puts the account back on free", () => {
    expect(planFor(accessRecord(false), now)).toBe("free");
  });
});
