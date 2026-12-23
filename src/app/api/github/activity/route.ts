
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

function formatEvent(event: GitHubEvent): ActivityEntry | null {
  const payload = getRecord(event.payload);
  const repository = getString(event.repo?.name, "Unknown repository");
  const createdAt = getString(event.created_at);

  if (!event.id || !createdAt) {
    return null;
  }

  let title = "Repository activity";
  let description = "";
  let url: string | null = null;

  switch (event.type) {
    case "PushEvent": {
      const commits = Array.isArray(payload.commits)
        ? payload.commits
        : [];

      const branch = getString(payload.ref)
        .replace("refs/heads/", "");

      title = "Pushed commits";
      description = `${commits.length || Number(payload.size) || 0} commit(s)${branch ? ` to ${branch}` : ""}`;
      break;
    }

    case "CreateEvent": {
      const refType = getString(payload.ref_type, "resource");
      const ref = getString(payload.ref);

      title = `Created ${refType}`;
      description = ref || "New repository resource created.";
      break;
    }

    case "DeleteEvent": {
      title = `Deleted ${getString(payload.ref_type, "resource")}`;
      description = getString(payload.ref, "Repository resource deleted.");
      break;
    }

    case "PullRequestEvent": {
      const pullRequest = getRecord(payload.pull_request);

      title = `Pull request ${getString(payload.action, "updated")}`;
      description = getString(pullRequest.title, "Pull request activity");
      url = getString(pullRequest.html_url) || null;
      break;
    }

    case "IssuesEvent": {
      const issue = getRecord(payload.issue);

      title = `Issue ${getString(payload.action, "updated")}`;
      description = getString(issue.title, "Issue activity");
      url = getString(issue.html_url) || null;
      break;
    }

    case "IssueCommentEvent": {
      const issue = getRecord(payload.issue);

      title = "Commented on an issue";
      description = getString(issue.title, "Issue comment");
      url = getString(issue.html_url) || null;
      break;
    }

    case "WatchEvent":
      title = "Starred repository";
      description = "Repository added to starred projects.";
      break;

    case "ForkEvent": {
      const fork = getRecord(payload.forkee);

      title = "Forked repository";
      description = getString(fork.full_name, "Repository forked.");
      url = getString(fork.html_url) || null;
      break;
    }

    case "ReleaseEvent": {
      const release = getRecord(payload.release);

      title = `Release ${getString(payload.action, "published")}`;
      description = getString(
        release.name,
        getString(release.tag_name, "New release")
      );
      url = getString(release.html_url) || null;
      break;
    }

    case "PublicEvent":
      title = "Made repository public";
      description = "Repository visibility changed.";
      break;

    case "MemberEvent":
      title = "Repository member updated";
      description = getString(payload.action, "Membership activity");
      break;

    default:
      title = event.type?.replace("Event", "") || title;
      description = "GitHub repository activity.";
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

export async function GET() {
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
      .map(formatEvent)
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
