import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findBlobInTree,
  readJsonResponseLimited,
  ResponseBodyTooLargeError,
} from "../src/lib/github-file.mjs";

describe("readJsonResponseLimited", () => {
  it("rejects and cancels a blob response as soon as it exceeds the byte limit", async () => {
    let canceled = false;
    const response = new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(5));
          controller.enqueue(new Uint8Array(5));
        },
        cancel() {
          canceled = true;
        },
      })
    );

    await assert.rejects(
      readJsonResponseLimited(response, 8),
      ResponseBodyTooLargeError
    );
    assert.equal(canceled, true);
  });

  it("accepts a JSON blob response within the byte limit", async () => {
    const payload = { size: 3, encoding: "base64", content: "YWJj" };
    const response = new Response(JSON.stringify(payload));

    assert.deepEqual(
      await readJsonResponseLimited(response, 1024),
      payload
    );
  });
});

describe("findBlobInTree", () => {
  const entry = {
    type: "blob",
    path: "src/app.ts",
    sha: "a".repeat(40),
    size: 128,
  };

  it("accepts only an exact path and SHA pair from the tree", () => {
    assert.deepEqual(
      findBlobInTree([entry], "src/app.ts", entry.sha),
      entry
    );
  });

  it("rejects a valid SHA paired with a different supported path", () => {
    assert.equal(findBlobInTree([entry], "src/secret.ts", entry.sha), null);
  });

  it("rejects a valid path paired with a different SHA", () => {
    assert.equal(findBlobInTree([entry], entry.path, "b".repeat(40)), null);
  });
});
