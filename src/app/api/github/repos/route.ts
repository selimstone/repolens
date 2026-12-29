
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type GitHubRepository = {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  default_branch: string;
  private: boolean;
  fork: boolean;
  archived: boolean;
  disabled: boolean;
  owner: {
    login: string;
  };
};

const MAX_REPOSITORY_PAGES = 10;

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "GitHub bağlantısı için önce giriş yapmalısınız." },
        { status: 401 }
      );
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const githubToken = session?.provider_token;

    if (!githubToken) {
      return NextResponse.json(
        {
          error:
            "GitHub access token bulunamadı. Lütfen GitHub hesabınızı yeniden bağlayın.",
          reconnectRequired: true,
        },
        { status: 401 }
      );
    }

    const username =
      user.user_metadata?.user_name ||
      user.user_metadata?.preferred_username;

    if (!username) {
      return NextResponse.json(
        { error: "GitHub kullanıcı adı bulunamadı." },
        { status: 400 }
      );
    }

    const repositories: GitHubRepository[] = [];
    const seenRepositoryIds = new Set<number>();

    let page = 1;

    while (true) {
      const params = new URLSearchParams({
        visibility: "all",
        affiliation: "owner,collaborator,organization_member",
        sort: "updated",
        direction: "desc",
        per_page: "100",
        page: String(page),
      });

      const response = await fetch(
        `https://api.github.com/user/repos?${params.toString()}`,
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

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        console.error("GitHub repositories API error:", {
          status: response.status,
          message: errorData.message,
        });

        if (response.status === 401) {
          return NextResponse.json(
            {
              error:
                "GitHub bağlantınızın süresi dolmuş. Lütfen yeniden bağlanın.",
              reconnectRequired: true,
            },
            { status: 401 }
          );
        }

        if (response.status === 403) {
          return NextResponse.json(
            {
              error:
                "GitHub depo erişimi reddedildi. OAuth izinlerini ve API kullanım limitini kontrol edin.",
              reconnectRequired: true,
              githubMessage: errorData.message || null,
            },
            { status: 403 }
          );
        }

        return NextResponse.json(
          {
            error: "GitHub depoları alınamadı.",
            githubStatus: response.status,
            githubMessage:
              errorData.message || "Unknown GitHub API error.",
          },
          { status: response.status }
        );
      }

      const batch: unknown = await response.json();

      if (!Array.isArray(batch)) {
        return NextResponse.json(
          { error: "GitHub geçerli bir depo listesi döndürmedi." },
          { status: 502 }
        );
      }

      for (const repository of batch as GitHubRepository[]) {
        if (!seenRepositoryIds.has(repository.id)) {
          seenRepositoryIds.add(repository.id);
          repositories.push(repository);
        }
      }

      if (batch.length < 100) {
        break;
      }
      if (page >= MAX_REPOSITORY_PAGES) {
        break;
      }

      page++;
    }

    const formattedRepositories = repositories.map((repository) => ({
      id: repository.id,
      name: repository.name,
      fullName: repository.full_name,
      owner: repository.owner.login,
      description: repository.description,
      url: repository.html_url,
      language: repository.language,
      stars: repository.stargazers_count,
      forks: repository.forks_count,
      updatedAt: repository.updated_at,
      defaultBranch: repository.default_branch,
      isPrivate: repository.private,
      isFork: repository.fork,
      isArchived: repository.archived,
      isDisabled: repository.disabled,
    }));

    return NextResponse.json(
      {
        username,
        total: formattedRepositories.length,
        repositories: formattedRepositories,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Repository API error:", error);

    return NextResponse.json(
      { error: "Beklenmeyen bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
