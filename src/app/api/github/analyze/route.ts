
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { analyzeRepository } from "@/lib/analyzer";

const EXTENSIONS = [
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".py",
  ".java",
  ".go",
  ".rs",
];

const MAX_FILES = 200;
const MAX_FILE_SIZE = 500 * 1024;
const MAX_TOTAL_SIZE = 5 * 1024 * 1024;

export async function POST(request: Request) {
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
          error:
            "GitHub access token not found. Please reconnect GitHub.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { owner, repo, branch = "main" } = body;

    if (
      typeof owner !== "string" ||
      typeof repo !== "string" ||
      typeof branch !== "string" ||
      !/^[a-zA-Z0-9_.-]+$/.test(owner) ||
      !/^[a-zA-Z0-9_.-]+$/.test(repo) ||
      !/^[a-zA-Z0-9_.-]+$/.test(branch)
    ) {
      return NextResponse.json(
        { error: "Invalid repository selection." },
        { status: 400 }
      );
    }

    const base = `https://api.github.com/repos/${encodeURIComponent(
      owner
    )}/${encodeURIComponent(repo)}`;

    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${githubToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
    };

    const treeResponse = await fetch(
      `${base}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
      {
        headers,
        cache: "no-store",
      }
    );

    if (!treeResponse.ok) {
      const errorData = await treeResponse.json().catch(() => ({}));

      console.error("GitHub tree API error:", {
        status: treeResponse.status,
        message: errorData.message,
      });

      return NextResponse.json(
        {
          error: "Could not fetch repository tree.",
          githubStatus: treeResponse.status,
          githubMessage:
            errorData.message || "Unknown GitHub API error.",
        },
        { status: treeResponse.status }
      );
    }

    const tree = await treeResponse.json();
    const commitSha = tree.sha;

    if (tree.truncated) {
      return NextResponse.json(
        { error: "Repository tree is too large for this analysis." },
        { status: 413 }
      );
    }

    const treeEntries = tree.tree ?? [];

    // File Explorer için repository'deki bütün dosyaları gönder.
    const repositoryTree = treeEntries
      .filter(
        (item: { type: string; path: string; sha: string }) =>
          item.type === "blob" &&
          typeof item.path === "string" &&
          typeof item.sha === "string"
      )
      .map(
        (item: {
          path: string;
          sha: string;
          size?: number;
        }) => ({
          path: item.path,
          sha: item.sha,
          size: item.size ?? 0,
        })
      );

    // Kod analizi için desteklenen bütün dilleri dahil et.
    const entries = treeEntries
      .filter(
        (item: { type: string; path: string; size?: number }) =>
          item.type === "blob" &&
          typeof item.path === "string" &&
          EXTENSIONS.some((ext) =>
            item.path.toLowerCase().endsWith(ext)
          ) &&
          (item.size ?? 0) <= MAX_FILE_SIZE
      )
      .sort((a: { path: string }, b: { path: string }) => {
        const priority = (path: string) => {
          const lowerPath = path.toLowerCase();

          if (lowerPath.endsWith(".tsx")) return 0;
          if (lowerPath.endsWith(".jsx")) return 1;
          if (lowerPath.endsWith(".ts")) return 2;
          if (lowerPath.endsWith(".js")) return 3;
          if (lowerPath.endsWith(".py")) return 4;
          if (lowerPath.endsWith(".java")) return 5;
          if (lowerPath.endsWith(".go")) return 6;

          return 7;
        };

        return priority(a.path) - priority(b.path);
      })
      .slice(0, MAX_FILES);

    const tsconfigEntry = treeEntries.find(
      (item: { type: string; path: string; size?: number }) =>
        item.type === "blob" &&
        item.path === "tsconfig.json" &&
        (item.size ?? 0) <= MAX_FILE_SIZE
    );

    const downloadEntries = [
      ...entries,
      ...(tsconfigEntry &&
      !entries.some(
        (item: { path: string }) => item.path === "tsconfig.json"
      )
        ? [tsconfigEntry]
        : []),
    ];

    const totalSize = downloadEntries.reduce(
      (sum: number, item: { size?: number }) =>
        sum + (item.size ?? 0),
      0
    );

    if (totalSize > MAX_TOTAL_SIZE) {
      return NextResponse.json(
        { error: "Repository exceeds the 5 MB analysis limit." },
        { status: 413 }
      );
    }

    const downloadedFiles = await Promise.all(
      downloadEntries.map(
        async (item: { path: string; sha: string }) => {
          const response = await fetch(
            `${base}/git/blobs/${item.sha}`,
            {
              headers,
              cache: "no-store",
            }
          );

          if (!response.ok) {
            throw new Error(
              `Could not read ${item.path}: ${response.status}`
            );
          }

          const blob = await response.json();

          if (blob.encoding !== "base64" || !blob.content) {
            throw new Error(`Unsupported encoding: ${item.path}`);
          }

          return {
            path: item.path,
            sha: item.sha,
            content: Buffer.from(
              blob.content,
              "base64"
            ).toString("utf-8"),
          };
        }
      )
    );

    const tsconfigContent =
      downloadedFiles.find(
        (file) => file.path === "tsconfig.json"
      )?.content ?? null;

    const files = downloadedFiles.filter(
      (file) => file.path !== "tsconfig.json"
    );

    // analyzeRepository artık async çalışıyor.
    const analysis = await analyzeRepository(
      files,
      tsconfigContent
    );

    const shaByPath = new Map(
      downloadedFiles.map((file) => [file.path, file.sha])
    );

    const filesWithSha = analysis.files.map((file) => ({
      ...file,
      sha: shaByPath.get(file.path) ?? "",
    }));

    return NextResponse.json(
      {
        repository: `${owner}/${repo}`,
        branch,
        commitSha,
        analyzedAt: new Date().toISOString(),
        repositoryTree,
        ...analysis,
        files: filesWithSha,
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Repository analysis error:", error);

    return NextResponse.json(
      { error: "Repository analysis failed." },
      { status: 500 }
    );
  }
}
