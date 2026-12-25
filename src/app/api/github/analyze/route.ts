
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { analyzeRepository } from "@/lib/analyzer";
import { isValidGitRef } from "@/lib/github-ref.mjs";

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
const MAX_CONCURRENT_DOWNLOADS = 8;
const GITHUB_REQUEST_TIMEOUT_MS = 20_000;

class GitHubApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "GitHubApiError";
  }
}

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
      !isValidGitRef(branch)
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
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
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

    const commitResponse = await fetch(
      `${base}/commits/${encodeURIComponent(branch)}`,
      { headers, cache: "no-store", signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS) }
    );
    if (!commitResponse.ok) {
      const errorData = await commitResponse.json().catch(() => ({}));
      return NextResponse.json(
        { error: "Could not resolve repository commit.", githubStatus: commitResponse.status, githubMessage: errorData.message || "Unknown GitHub API error." },
        { status: commitResponse.status }
      );
    }
    const [tree, commit] = await Promise.all([treeResponse.json(), commitResponse.json()]);
    const commitSha = typeof commit.sha === "string" ? commit.sha : null;
    if (!commitSha) return NextResponse.json({ error: "GitHub returned an invalid commit reference." }, { status: 502 });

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
          if (lowerPath.endsWith(".rs")) return 7;
          return 8;
        };
        return priority(a.path) - priority(b.path);
      });

    const skippedFilesDueToLimit = Math.max(0, entries.length - MAX_FILES);
    const selectedEntries = entries.slice(0, MAX_FILES);

    const metadataEntries = ["tsconfig.json", "go.mod"]
      .map((metadataPath) =>
        treeEntries.find(
          (item: { type: string; path: string; size?: number }) =>
            item.type === "blob" && item.path === metadataPath &&
            (item.size ?? 0) <= MAX_FILE_SIZE
        )
      )
      .filter(Boolean);

    const downloadEntries = [
      ...selectedEntries,
      ...metadataEntries.filter(
        (metadata: { path: string } | undefined) =>
          metadata && !selectedEntries.some((item: { path: string }) => item.path === metadata.path)
      ),
    ] as { path: string; sha: string; size?: number }[];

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

    const downloadedFiles: { path: string; sha: string; content: string }[] = new Array(downloadEntries.length);
    let nextDownloadIndex = 0;

    async function downloadBlob(item: { path: string; sha: string }) {
      let response: Response | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        response = await fetch(`${base}/git/blobs/${item.sha}`, {
          headers, cache: "no-store", signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
        });
        if (response.ok) break;
        const retryable = response.status === 429 || response.status >= 500;
        if (!retryable || attempt === 2) {
          const errorData = await response.json().catch(() => ({}));
          throw new GitHubApiError(response.status, errorData.message || `Could not read ${item.path}.`);
        }
        const retryAfterSeconds = Number(response.headers.get("retry-after"));
        const delay = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
          ? Math.min(retryAfterSeconds * 1000, 2_000) : 250 * 2 ** attempt;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      if (!response?.ok) throw new GitHubApiError(502, `Could not read ${item.path}.`);
      const blob = await response.json();
      if (blob.encoding !== "base64" || typeof blob.content !== "string") {
        throw new GitHubApiError(422, `Unsupported GitHub blob encoding for ${item.path}.`);
      }
      return { path: item.path, sha: item.sha, content: Buffer.from(blob.content, "base64").toString("utf-8") };
    }

    async function downloadWorker() {
      while (true) {
        const index = nextDownloadIndex++;
        if (index >= downloadEntries.length) return;
        downloadedFiles[index] = await downloadBlob(downloadEntries[index]);
      }
    }
    const workerCount = Math.min(MAX_CONCURRENT_DOWNLOADS, downloadEntries.length);
    await Promise.all(Array.from({ length: workerCount }, () => downloadWorker()));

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
        treeSha: tree.sha,
        analyzedAt: new Date().toISOString(),
        repositoryTree,
        analysisCoverage: {
          analyzedFiles: selectedEntries.length,
          skippedFilesDueToLimit,
          maxFiles: MAX_FILES,
          maxFileSizeBytes: MAX_FILE_SIZE,
          maxTotalSizeBytes: MAX_TOTAL_SIZE,
        },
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
    if (error instanceof GitHubApiError) {
      const status = error.status >= 400 && error.status < 500 ? error.status : 502;
      return NextResponse.json(
        { error: "A GitHub request failed during repository analysis.", githubStatus: error.status },
        { status }
      );
    }
    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json(
        { error: "GitHub request timed out. Please try again." },
        { status: 504 }
      );
    }
    return NextResponse.json({ error: "Repository analysis failed." }, { status: 500 });
  }
}
