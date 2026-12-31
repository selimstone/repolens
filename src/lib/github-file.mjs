export class ResponseBodyTooLargeError extends Error {
  constructor() {
    super("GitHub response exceeded the allowed size.");
    this.name = "ResponseBodyTooLargeError";
  }
}

export async function readJsonResponseLimited(response, maxBytes) {
  const contentLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    await response.body?.cancel();
    throw new ResponseBodyTooLargeError();
  }

  if (!response.body) {
    throw new Error("GitHub returned an empty response.");
  }

  const reader = response.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new ResponseBodyTooLargeError();
      }

      chunks.push(Buffer.from(value));
    }
  } catch (error) {
    try {
      await reader.cancel();
    } catch {
      // The stream may already be canceled or closed.
    }
    throw error;
  } finally {
    reader.releaseLock();
  }

  return JSON.parse(Buffer.concat(chunks, totalBytes).toString("utf8"));
}

export function findBlobInTree(tree, filePath, blobSha) {
  if (!Array.isArray(tree)) return null;

  return (
    tree.find(
      (entry) =>
        entry?.type === "blob" &&
        entry.path === filePath &&
        entry.sha === blobSha &&
        typeof entry.size === "number"
    ) ?? null
  );
}
