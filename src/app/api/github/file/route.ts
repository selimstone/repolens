import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE = 500 * 1024;

const SUPPORTED_EXTENSIONS = [
  ".js", ".jsx", ".ts", ".tsx",
  ".mjs", ".cjs",
  ".py", ".go", ".java",
  ".json", ".jsonc",
  ".md", ".mdx",
  ".txt", ".text",
  ".css", ".scss", ".sass",
  ".html", ".htm",
  ".xml", ".svg",
  ".yml", ".yaml",
  ".toml", ".ini",
  ".sh", ".bash",
  ".sql",
  ".prisma",
  ".graphql", ".gql",
  ".env.example",
  ".gitignore",
  ".gitattributes",
  ".editorconfig",
  ".prettierrc",
  ".npmrc",
  ".nvmrc",
  ".vercelignore",
  ".dockerignore",
  ".gitmodules",
  ".lock",
];

const SUPPORTED_FILENAMES = [
  "LICENSE",
  "Dockerfile",
  "Makefile",
  "Procfile",
  "Justfile",
  "Gemfile",
  "Rakefile",
];

function isSupportedTextFile(path: string) {
  const filename = path.split("/").pop()?.toLowerCase() ?? "";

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
        { error: "GitHub access token not found. Please reconnect GitHub." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const owner = searchParams.get("owner");
    const repo = searchParams.get("repo");
    const sha = searchParams.get("sha");
    const path = searchParams.get("path");

    if (!owner || !repo || !sha || !path) {
      return NextResponse.json(
        { error: "Owner, repo, sha and path are required." },
        { status: 400 }
      );
    }

    if (
      owner !== user.user_metadata?.user_name ||
      !/^[a-zA-Z0-9_.-]+$/.test(owner) ||
      !/^[a-zA-Z0-9_.-]+$/.test(repo) ||
      !/^[a-f0-9]{40}$/i.test(sha) ||
      path.startsWith("/") ||
      path.split("/").some((part) => part === "..") ||
      !isSupportedTextFile(path)
    ) {
      return NextResponse.json(
        { error: "Invalid file request or unsupported file type." },
        { status: 403 }
      );
    }

    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${sha}`;

    const response = await fetch(apiUrl, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${githubToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "GitHub file could not be fetched." },
        { status: response.status }
      );
    }

    const blob = await response.json();

    if (blob.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File exceeds the 500 KB viewing limit." },
        { status: 413 }
      );
    }

    if (blob.encoding !== "base64" || !blob.content) {
      return NextResponse.json(
        { error: "Unsupported GitHub file encoding." },
        { status: 422 }
      );
    }

const content = Buffer.from(
  blob.content,
  "base64"
)
  .toString("utf-8")
  .replace(/^\uFEFF/, "");

    return NextResponse.json({
      repository: `${owner}/${repo}`,
      path,
      sha,
      size: blob.size,
      content,
    });
  } catch (error) {
    console.error("GitHub file error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}