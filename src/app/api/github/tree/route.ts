
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isValidGitRef } from "@/lib/github-ref.mjs";

const SUPPORTED_EXTENSIONS = [".js", ".jsx", ".ts", ".tsx", ".py", ".java", ".go", ".rs"];
const MAX_TREE_ENTRIES = 20_000;

export async function GET(request: Request) {
  try {

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const { data: { session } } = await supabase.auth.getSession();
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
    const branch = searchParams.get("branch") || "main";

    if (!owner || !repo) {
      return NextResponse.json(
        { error: "Owner and repository are required." },
        { status: 400 }
      );
    }

    if (
      !/^[a-zA-Z0-9_.-]+$/.test(owner) ||
      !/^[a-zA-Z0-9_.-]+$/.test(repo) ||
      !isValidGitRef(branch)
    ) {
      return NextResponse.json(
        { error: "Invalid repository selection." },
        { status: 403 }
      );
    }

    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`;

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
        { error: "GitHub repository tree could not be fetched." },
        { status: response.status }
      );
    }

    const data = await response.json();
    if (data.truncated === true) {
      return NextResponse.json(
        { error: "Repository tree is too large to inspect safely." },
        { status: 413 }
      );
    }

    if (!Array.isArray(data.tree) || data.tree.length > MAX_TREE_ENTRIES) {
      return NextResponse.json(
        { error: "Repository tree exceeds the inspection limit." },
        { status: 413 }
      );
    }

    const files = (data.tree ?? [])
      .filter(
        (item: { type: string; path: string; size?: number }) =>
          item.type === "blob" &&
          SUPPORTED_EXTENSIONS.some((extension) =>
            item.path.toLowerCase().endsWith(extension)
          )
      )
      .map(
        (item: { path: string; size?: number; sha: string }) => ({
          path: item.path,
          size: item.size ?? 0,
          sha: item.sha,
        })
      );

    return NextResponse.json({
      repository: `${owner}/${repo}`,
      branch,
      totalFiles: files.length,
      files,
    });
  } catch (error) {
    console.error("Repository tree error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
