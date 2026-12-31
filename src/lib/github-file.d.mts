export class ResponseBodyTooLargeError extends Error {}

export function readJsonResponseLimited(
  response: Response,
  maxBytes: number
): Promise<unknown>;

export function findBlobInTree(
  tree: unknown,
  filePath: string,
  blobSha: string
): { type: "blob"; path: string; sha: string; size: number } | null;
