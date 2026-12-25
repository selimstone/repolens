import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidGitRef } from "../src/lib/github-ref.mjs";

describe("isValidGitRef", () => {
  it("accepts normal and namespaced branch names", () => {
    for (const branch of [
      "main",
      "develop",
      "feature/login",
      "release/2026.12",
      "hotfix/oauth_callback",
      "team/backend/fix-timeout",
    ]) {
      assert.equal(isValidGitRef(branch), true, branch);
    }
  });

  it("rejects malformed or unsafe refs", () => {
    for (const branch of [
      "",
      "@",
      "/feature",
      "feature/",
      "feature//login",
      "feature..login",
      "feature/@{login}",
      "feature name",
      "feature~1",
      "feature?debug",
      "feature\\login",
      ".hidden",
      "feature/.hidden",
      "feature/name.",
      "feature/name.lock",
      "a".repeat(256),
    ]) {
      assert.equal(isValidGitRef(branch), false, branch);
    }
  });
});
