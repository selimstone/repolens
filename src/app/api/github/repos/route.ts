import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    // 1. Kullanıcı oturumunu doğrula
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

    // 2. GitHub token kontrolü
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const githubToken = session?.provider_token;

    if (!githubToken) {
      return NextResponse.json(
        {
          error: "GitHub access token not found. Please reconnect GitHub.",
          reconnectRequired: true,
        },
        { status: 401 }
      );
    }

    // 3. GitHub kullanıcı adını al
    const username =
      user.user_metadata?.user_name ||
      user.user_metadata?.preferred_username;

    if (!username) {
      return NextResponse.json(
        { error: "GitHub kullanıcı adı bulunamadı." },
        { status: 400 }
      );
    }

    // 4. GitHub API üzerinden depoları getir
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?type=owner&sort=updated&per_page=100`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${githubToken}`,
          "X-GitHub-Api-Version": "2022-11-28",
        },
        cache: "no-store",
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
            error: "GitHub bağlantınızın süresi dolmuş. Lütfen yeniden bağlanın.",
            reconnectRequired: true,
          },
          { status: 401 }
        );
      }

      return NextResponse.json(
        {
          error: "GitHub depoları alınamadı.",
          githubStatus: response.status,
          githubMessage: errorData.message || "Unknown GitHub API error.",
        },
        { status: response.status }
      );
    }

    // 5. Depoları işle
    const repositories = await response.json();

    if (!Array.isArray(repositories)) {
      return NextResponse.json(
        { error: "GitHub geçerli bir depo listesi döndürmedi." },
        { status: 502 }
      );
    }

    const publicRepositories = repositories
      .filter((repo: { private: boolean }) => !repo.private)
      .map(
        (repo: {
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
        }) => ({
          id: repo.id,
          name: repo.name,
          fullName: repo.full_name,
          description: repo.description,
          url: repo.html_url,
          language: repo.language,
          stars: repo.stargazers_count,
          forks: repo.forks_count,
          updatedAt: repo.updated_at,
          defaultBranch: repo.default_branch,
        })
      );

    return NextResponse.json({
      username,
      repositories: publicRepositories,
    });
  } catch (error) {
    console.error("Repository API error:", error);

    return NextResponse.json(
      { error: "Beklenmeyen bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}