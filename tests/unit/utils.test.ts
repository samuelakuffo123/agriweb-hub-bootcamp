import { describe, expect, it } from "vitest";
import { cn, formatDateTime, isPast } from "@/lib/utils";

describe("utils", () => {
  it("cn merges class names", () => {
    expect(cn("a", false && "b", "c")).toContain("a");
  });
  it("formatDateTime handles invalid", () => {
    expect(formatDateTime("not-a-date")).toBe("—");
  });
  it("isPast detects past date", () => {
    expect(isPast("2000-01-01T00:00:00Z")).toBe(true);
  });
});
