
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  findBlobInTree,
  readJsonResponseLimited,
  ResponseBodyTooLargeError,
} from "@/lib/github-file.mjs";

const MAX_FILE_SIZE = 500 * 1024;
// 500 KB of content expands to about 667 KB as base64, plus JSON metadata.
const MAX_BLOB_RESPONSE_SIZE = 768 * 1024;

const SUPPORTED_EXTENSIONS = [
  // JavaScript / TypeScript
  ".js", ".jsx", ".ts", ".tsx",
  ".mjs", ".cjs", ".mts", ".cts",

  // Programming languages
  ".rs", ".py", ".go", ".java",
  ".c", ".h", ".cpp", ".cc", ".hpp",
  ".cs", ".php", ".rb", ".swift",
  ".kt", ".kts", ".scala", ".lua",
  ".dart", ".ex", ".exs", ".erl",
  ".hs", ".ml", ".mli", ".clj",

  // Configuration
  ".json", ".jsonc", ".json5",
  ".yml", ".yaml", ".toml",
  ".ini", ".cfg", ".conf",
  ".properties", ".xml",
  ".env", ".env.example",
  ".lock",

  // Documentation
  ".md", ".mdx", ".txt", ".text",
  ".rst", ".adoc", ".asciidoc",
  ".csv", ".tsv", ".log",

  // Web
  ".css", ".scss", ".sass",
  ".less", ".html", ".htm", ".svg",

  // Scripts
  ".sh", ".bash", ".zsh",
  ".bat", ".cmd", ".ps1",

  // Database and API
  ".sql", ".prisma", ".graphql", ".gql",

  // Backup and patches
  ".patch", ".diff", ".orig", ".bak",

  // Tool configuration
  ".gitignore", ".gitattributes",
  ".editorconfig", ".prettierrc",
  ".npmrc", ".nvmrc",
  ".vercelignore", ".dockerignore",
  ".gitmodules",
];

const SUPPORTED_FILENAMES = [
  "LICENSE",
  "LICENSE-APACHE",
  "LICENSE-MIT",
  "LICENSE.md",
  "COPYING",
  "COPYING.LESSER",
  "NOTICE",
  "AUTHORS",
  "CONTRIBUTORS",
  "CHANGELOG",
  "CONTRIBUTING",
  "SECURITY",
  "CODE_OF_CONDUCT",
  "PATENTS",
  "Makefile",
  "Dockerfile",
  "Procfile",
  "Gemfile",
  "Rakefile",
  "Justfile",
  "Cargo.lock",
  "Cargo.toml",
  "go.mod",
  "go.sum",
  "Gemfile.lock",
  "requirements",
  "requirements.txt",
];

function isSupportedFile(filePath: string): boolean {
  const filename = filePath.split("/").pop()?.toLowerCase() ?? "";

  return (
    SUPPORTED_FILENAMES.some(
      (name) => name.toLowerCase() === filename
    ) ||
    SUPPORTED_EXTENSIONS.some((extension) =>
      filename.endsWith(extension.toLowerCase())
    )
  );
}

export async function GET(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const githubToken = session?.provider_token;

    if (!githubToken) {
      return NextResponse.json(
        {
          error: "GitHub access token not found. Please reconnect GitHub.",
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const owner = searchParams.get("owner");
    const repo = searchParams.get("repo");
    const sha = searchParams.get("sha");
    const path = searchParams.get("path");
    const treeSha = searchParams.get("treeSha");

    if (!owner || !repo || !sha || !path || !treeSha) {
      return NextResponse.json(
        { error: "Owner, repo, sha, path and treeSha are required." },
        { status: 400 }
      );
    }

    if (
      !/^[a-zA-Z0-9_.-]+$/.test(owner) ||
      !/^[a-zA-Z0-9_.-]+$/.test(repo) ||
      !/^[a-f0-9]{40}$/i.test(sha) ||
      !/^[a-f0-9]{40}$/i.test(treeSha) ||
      path.startsWith("/") ||
      path.includes("\\") ||
      path.includes("\0") ||
      path.split("/").some((part) => part === "..") ||
      !isSupportedFile(path)
    ) {
      return NextResponse.json(
        { error: "Invalid file request or unsupported file type." },
        { status: 403 }
      );
    }

    const treeResponse = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}` +
        `/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(treeSha)}?recursive=1`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${githubToken}`,
          "X-GitHub-Api-Version": "2022-11-28",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      }
    );

    if (!treeResponse.ok) {
      return NextResponse.json(
        { error: "GitHub repository tree could not be verified." },
        { status: treeResponse.status }
      );
    }

    const tree = await treeResponse.json();
    if (tree.truncated === true) {
      return NextResponse.json(
        { error: "Repository tree is too large to verify safely." },
        { status: 413 }
      );
    }

    const treeEntry = findBlobInTree(tree.tree, path, sha);
    if (!treeEntry) {
      return NextResponse.json(
        { error: "The requested file does not match this repository tree." },
        { status: 403 }
      );
    }
    if (treeEntry.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File exceeds the 500 KB viewing limit." },
        { status: 413 }
      );
    }

    const apiUrl =
      `https://api.github.com/repos/${encodeURIComponent(owner)}` +
      `/${encodeURIComponent(repo)}/git/blobs/${encodeURIComponent(sha)}`;

    const response = await fetch(apiUrl, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${githubToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "GitHub file could not be fetched." },
        { status: response.status }
      );
    }

    let blob: unknown;
    try {
      blob = await readJsonResponseLimited(
        response,
        MAX_BLOB_RESPONSE_SIZE
      );
    } catch (error) {
      if (error instanceof ResponseBodyTooLargeError) {
        return NextResponse.json(
          { error: "GitHub file response exceeds the viewing limit." },
          { status: 413 }
        );
      }
      throw error;
    }

    if (!blob || typeof blob !== "object") {
      return NextResponse.json(
        { error: "GitHub returned an invalid file response." },
        { status: 502 }
      );
    }
    const githubBlob = blob as {
      size?: unknown;
      encoding?: unknown;
      content?: unknown;
    };

    if (
      typeof githubBlob.size !== "number" ||
      githubBlob.size > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        { error: "File exceeds the 500 KB viewing limit." },
        { status: 413 }
      );
    }

    if (
      githubBlob.encoding !== "base64" ||
      typeof githubBlob.content !== "string" ||
      !githubBlob.content
    ) {
      return NextResponse.json(
        { error: "Unsupported GitHub file encoding." },
        { status: 422 }
      );
    }

    const content = Buffer.from(githubBlob.content, "base64")
      .toString("utf-8")
      .replace(/^\uFEFF/, "");

    return NextResponse.json(
      {
        repository: `${owner}/${repo}`,
        path,
        sha,
        size: githubBlob.size,
        content,
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("GitHub file error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
