
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type GitHubEvent = {
  id?: string;
  type?: string;
  repo?: {
    name?: string;
  };
  created_at?: string;
  payload?: Record<string, unknown>;
};

type ActivityEntry = {
  id: string;
  type: string;
  repository: string;
  title: string;
  description: string;
  url: string | null;
  createdAt: string;
};

function getRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function getString(
  value: unknown,
  fallback = ""
): string {
  return typeof value === "string" ? value : fallback;
}

type Locale = "en" | "tr" | "de" | "fr";

const activityText = {
  en: {
    unknownRepository: "Unknown repository", repositoryActivity: "Repository activity",
    pushed: "Pushed commits", created: "Created", deleted: "Deleted", resource: "resource",
    branch: "branch", tag: "tag", pull: "Pull request", issue: "Issue", updated: "updated",
    comment: "Commented on an issue", issueComment: "Issue comment", starred: "Starred repository",
    starredDescription: "Repository added to starred projects.", forked: "Forked repository",
    forkedDescription: "Repository forked.", release: "Release", public: "Made repository public",
    visibility: "Repository visibility changed.", member: "Repository member updated",
    membership: "Membership activity", generic: "GitHub repository activity.",
    newResource: "New repository resource created.", resourceDeleted: "Repository resource deleted.",
  },
  tr: {
    unknownRepository: "Bilinmeyen depo", repositoryActivity: "Depo etkinliği",
    pushed: "Commit gönderildi", created: "Oluşturuldu:", deleted: "Silindi:", resource: "kaynak",
    branch: "dal", tag: "etiket", pull: "Pull request", issue: "Issue", updated: "güncellendi",
    comment: "Issue yorumlandı", issueComment: "Issue yorumu", starred: "Depo yıldızlandı",
    starredDescription: "Depo yıldızlanan projelere eklendi.", forked: "Depo çatallandı",
    forkedDescription: "Depo çatallandı.", release: "Sürüm", public: "Depo herkese açık yapıldı",
    visibility: "Depo görünürlüğü değiştirildi.", member: "Depo üyesi güncellendi",
    membership: "Üyelik etkinliği", generic: "GitHub depo etkinliği.",
    newResource: "Yeni depo kaynağı oluşturuldu.", resourceDeleted: "Depo kaynağı silindi.",
  },
  de: {
    unknownRepository: "Unbekanntes Repository", repositoryActivity: "Repository-Aktivität",
    pushed: "Commits übertragen", created: "Erstellt:", deleted: "Gelöscht:", resource: "Ressource",
    branch: "Branch", tag: "Tag", pull: "Pull Request", issue: "Issue", updated: "aktualisiert",
    comment: "Issue kommentiert", issueComment: "Issue-Kommentar", starred: "Repository markiert",
    starredDescription: "Repository zu markierten Projekten hinzugefügt.", forked: "Repository geforkt",
    forkedDescription: "Repository geforkt.", release: "Release", public: "Repository öffentlich gemacht",
    visibility: "Repository-Sichtbarkeit geändert.", member: "Repository-Mitglied aktualisiert",
    membership: "Mitgliedschaftsaktivität", generic: "GitHub-Repository-Aktivität.",
    newResource: "Neue Repository-Ressource erstellt.", resourceDeleted: "Repository-Ressource gelöscht.",
  },
  fr: {
    unknownRepository: "Dépôt inconnu", repositoryActivity: "Activité du dépôt",
    pushed: "Commits envoyés", created: "Créé :", deleted: "Supprimé :", resource: "ressource",
    branch: "branche", tag: "tag", pull: "Pull request", issue: "Issue", updated: "mise à jour",
    comment: "Commentaire sur une issue", issueComment: "Commentaire d'issue", starred: "Dépôt ajouté aux favoris",
    starredDescription: "Dépôt ajouté aux projets favoris.", forked: "Dépôt forké",
    forkedDescription: "Dépôt forké.", release: "Version", public: "Dépôt rendu public",
    visibility: "Visibilité du dépôt modifiée.", member: "Membre du dépôt mis à jour",
    membership: "Activité d'adhésion", generic: "Activité du dépôt GitHub.",
    newResource: "Nouvelle ressource de dépôt créée.", resourceDeleted: "Ressource de dépôt supprimée.",
  },
} satisfies Record<Locale, Record<string, string>>;

function localizeAction(action: string, locale: Locale): string {
  const map: Record<Locale, Record<string, string>> = {
    en: { opened: "opened", closed: "closed", reopened: "reopened", edited: "edited", synchronize: "updated", published: "published", created: "created", deleted: "deleted" },
    tr: { opened: "açıldı", closed: "kapatıldı", reopened: "yeniden açıldı", edited: "düzenlendi", synchronize: "güncellendi", published: "yayınlandı", created: "oluşturuldu", deleted: "silindi" },
    de: { opened: "eröffnet", closed: "geschlossen", reopened: "wiedereröffnet", edited: "bearbeitet", synchronize: "aktualisiert", published: "veröffentlicht", created: "erstellt", deleted: "gelöscht" },
    fr: { opened: "ouverte", closed: "fermée", reopened: "rouverte", edited: "modifiée", synchronize: "mise à jour", published: "publiée", created: "créée", deleted: "supprimée" },
  };
  return map[locale][action] ?? activityText[locale].updated;
}

function formatEvent(event: GitHubEvent, locale: Locale): ActivityEntry | null {
  const copy = activityText[locale];
  const payload = getRecord(event.payload);
  const repository = getString(event.repo?.name, copy.unknownRepository);
  const createdAt = getString(event.created_at);

  if (!event.id || !createdAt) {
    return null;
  }

  let title = copy.repositoryActivity;
  let description = "";
  let url: string | null = null;

  switch (event.type) {
    case "PushEvent": {
      const commits = Array.isArray(payload.commits)
        ? payload.commits
        : [];

      const branch = getString(payload.ref)
        .replace("refs/heads/", "");

      const count = commits.length || Number(payload.size) || 0;
      title = copy.pushed;
      const to = locale === "tr" ? "dalına" : locale === "de" ? "auf" : locale === "fr" ? "sur" : "to";
      description = locale === "en"
        ? count + " commit(s)" + (branch ? " to " + branch : "")
        : locale === "tr"
          ? count + " commit" + (branch ? " " + branch + " " + to : "")
          : locale === "de"
            ? count + " Commit(s)" + (branch ? " " + to + " " + branch : "")
            : count + " commit(s)" + (branch ? " " + to + " " + branch : "");
      break;
    }

    case "CreateEvent": {
      const rawRefType = getString(payload.ref_type, copy.resource);
      const refType = rawRefType === "branch" ? copy.branch : rawRefType === "tag" ? copy.tag : copy.resource;
      const ref = getString(payload.ref);
      title = copy.created + " " + refType;
      description = ref || copy.newResource;
      break;
    }

    case "DeleteEvent": {
      const rawRefType = getString(payload.ref_type, copy.resource);
      const refType = rawRefType === "branch" ? copy.branch : rawRefType === "tag" ? copy.tag : copy.resource;
      title = copy.deleted + " " + refType;
      description = getString(payload.ref, copy.resourceDeleted);
      break;
    }

    case "PullRequestEvent": {
      const pullRequest = getRecord(payload.pull_request);

      title = copy.pull + " " + localizeAction(getString(payload.action, "updated"), locale);
      description = getString(pullRequest.title, "Pull request activity");
      url = getString(pullRequest.html_url) || null;
      break;
    }

    case "IssuesEvent": {
      const issue = getRecord(payload.issue);

      title = copy.issue + " " + localizeAction(getString(payload.action, "updated"), locale);
      description = getString(issue.title, "Issue activity");
      url = getString(issue.html_url) || null;
      break;
    }

    case "IssueCommentEvent": {
      const issue = getRecord(payload.issue);

      title = copy.comment;
      description = getString(issue.title, copy.issueComment);
      url = getString(issue.html_url) || null;
      break;
    }

    case "WatchEvent":
      title = copy.starred;
      description = copy.starredDescription;
      break;

    case "ForkEvent": {
      const fork = getRecord(payload.forkee);

      title = copy.forked;
      description = getString(fork.full_name, copy.forkedDescription);
      url = getString(fork.html_url) || null;
      break;
    }

    case "ReleaseEvent": {
      const release = getRecord(payload.release);

      title = copy.release + " " + localizeAction(getString(payload.action, "published"), locale);
      description = getString(
        release.name,
        getString(release.tag_name, "New release")
      );
      url = getString(release.html_url) || null;
      break;
    }

    case "PublicEvent":
      title = copy.public;
      description = copy.visibility;
      break;

    case "MemberEvent":
      title = copy.member;
      description = getString(payload.action, copy.membership);
      break;

    default:
      title = event.type?.replace("Event", "") || title;
      description = copy.generic;
  }

  return {
    id: event.id,
    type: event.type || "UnknownEvent",
    repository,
    title,
    description,
    url,
    createdAt,
  };
}

export async function GET(request: Request) {
  const requestedLocale = new URL(request.url).searchParams.get("locale");
  const locale: Locale =
    requestedLocale === "tr" || requestedLocale === "de" || requestedLocale === "fr"
      ? requestedLocale
      : "en";
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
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
          error: "GitHub access token not found. Please reconnect GitHub.",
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
        { error: "GitHub username not found." },
        { status: 400 }
      );
    }

    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/events?per_page=30`,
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

      console.error("GitHub activity API error:", {
        status: response.status,
        message: errorData.message,
      });

      return NextResponse.json(
        {
          error: "Could not fetch GitHub activity.",
          githubStatus: response.status,
          githubMessage: errorData.message || null,
          reconnectRequired: response.status === 401,
        },
        { status: response.status }
      );
    }

    const events: unknown = await response.json();

    if (!Array.isArray(events)) {
      return NextResponse.json(
        { error: "GitHub returned an invalid activity list." },
        { status: 502 }
      );
    }

    const activities = (events as GitHubEvent[])
      .map((event) => formatEvent(event, locale))
      .filter((event): event is ActivityEntry => event !== null)
      .slice(0, 20);

    return NextResponse.json(
      {
        username,
        total: activities.length,
        activities,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("GitHub activity route error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
