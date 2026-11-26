import { describe, expect, it } from "vitest";

// Unit-level timing policy: acceptance is based on received_at <= deadline + grace.
function isAccepted(receivedAt: string, deadline: string, graceSeconds = 0) {
  return new Date(receivedAt).getTime() <= new Date(deadline).getTime() + graceSeconds * 1000;
}

describe("deadline timing policy", () => {
  it("accepts before deadline", () => {
    expect(isAccepted("2026-01-01T10:00:00Z", "2026-01-01T10:05:00Z")).toBe(true);
  });
  it("accepts at deadline", () => {
    expect(isAccepted("2026-01-01T10:05:00Z", "2026-01-01T10:05:00Z")).toBe(true);
  });
  it("rejects after deadline", () => {
    expect(isAccepted("2026-01-01T10:05:01Z", "2026-01-01T10:05:00Z")).toBe(false);
  });
  it("supports grace period", () => {
    expect(isAccepted("2026-01-01T10:05:10Z", "2026-01-01T10:05:00Z", 10)).toBe(true);
  });
});
