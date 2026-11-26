import { describe, expect, it } from "vitest";
import { makeRepoName } from "@/lib/github/provision";

describe("repo naming/provision helpers", () => {
  it("creates safe deterministic repo names", () => {
    expect(makeRepoName("Git Basics 101", "Samuel_A")).toBe("git-basics-101-samuel-a");
  });
});
