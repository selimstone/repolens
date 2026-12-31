"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useI18n } from "@/lib/i18n";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import type { Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import GitHubConnectButton from "@/components/GitHubConnectButton";
import ArchitectureExplorer from "@/components/ArchitectureExplorer";
import ImpactAnalysis from "@/components/ImpactAnalysis";
import FileExplorer from "@/components/FileExplorer";
import CodeHealth from "@/components/CodeHealth";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  ChevronDown,
  CircleAlert,
  Code2,
  FileCode2,
  Files,
  FolderGit2,
  GitBranch,
  GitFork,
  LayoutDashboard,
  Network,
  Search,
  Settings2,
  ShieldCheck,
  X,
  type LucideIcon,
} from "lucide-react";

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, href: "#dashboard", active: true },
      { label: "Architecture", icon: Network, href: "#architecture" },
      { label: "Files", icon: Files, href: "#files" },
    ],
  },
  {
    title: "ANALYSIS",
    items: [
      { label: "Code Health", icon: ShieldCheck, href: "#code-health" },
      { label: "Impact Analysis", icon: GitBranch, href: "#impact-analysis" },
    ],
  },
];

type Repository = {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  language: string | null;
  stars: number;
  forks: number;
  updatedAt: string;
  defaultBranch: string;
  isPrivate: boolean;
};

type ActivityEntry = {
  id: string;
  type: string;
  repository: string;
  title: string;
  description: string;
  url: string | null;
  createdAt: string;
  totalFiles?: number;
  totalComponents?: number;
};

type AnalysisResult = {
  repositoryTree: {
    path: string;
    sha: string;
    size: number;
  }[];
  repository: string;
  branch: string;
  commitSha: string;
  treeSha: string;
  analyzedAt: string;

  summary: {
    totalFiles: number;
    totalLines: number;
    totalImports: number;
    totalComponents: number;
    filesWithErrors: number;
    totalDependencies: number;
    externalDependencies: number;
    unresolvedImports: number;
    circularDependencies: number;
  };

  files: {
    path: string;
    sha: string;
    lines: number;
    imports: string[];
    components: string[];
    stateHooks: number;
    jsxElements: number;
    functions: number;
    complexity: number;
    parseErrors: {
      message: string;
      line: number | null;
      column: number | null;
    }[];
    hasErrors: boolean;
  }[];

  imports: {
    file: string;
    dependency: string;
  }[];

  components: {
    name: string;
    file: string;
  }[];

  dependencyGraph: {
    nodes: {
      id: string;
      label: string;
      path: string;
      lines: number;
    }[];
    edges: {
      id: string;
      source: string;
      target: string;
      specifier: string;
    }[];
  };

  unresolvedImports: {
    file: string;
    dependency: string;
  }[];

  externalDependencies: string[];
  circularDependencies: string[][];

  codeHealth: {
    thresholds: {
      largeFile: number;
      highComplexity: number;
    };
    largeFiles: AnalysisResult["files"];
    highComplexityFiles: AnalysisResult["files"];
    unusedFiles: string[];
    syntaxErrors: {
      path: string;
      errors: {
        message: string;
        line: number | null;
        column: number | null;
      }[];
    }[];
  };
};

export default function Home() {
  type GitHubStatus =
  | "loading"
  | "connected"
  | "disconnected"
  | "reconnect";

const { t, locale, formatDate, formatDateTime, formatNumber } = useI18n();
const [githubStatus, setGithubStatus] =
  useState<GitHubStatus>("loading");
const [settingsTab, setSettingsTab] = useState<
  "account" | "application"
>("account");
const [developerProfile, setDeveloperProfile] = useState<{
  name: string;
  email: string;
  avatar: string;
}>({
  name: "Developer",
  email: "",
  avatar: "",
});
useEffect(() => {
  const supabase = createClient();
  let mounted = true;

  async function checkConnection(session: Session | null) {
    if (!mounted) return;

    if (!session) {
      setGithubStatus("disconnected");
      return;
    }

    const provider = session.user?.app_metadata?.provider;

    const isGitHub =
      provider === "github" ||
      session.user?.identities?.some(
        identity => identity.provider === "github"
      );

    if (!isGitHub) {
      setGithubStatus("disconnected");
      return;
    }

    if (!session.provider_token) {
      setGithubStatus("reconnect");
      return;
    }

    try {
      const response = await fetch("/api/github/repos", {
        method: "GET",
        cache: "no-store",
      });

      if (!mounted) return;

      if (response.status === 401) {
        setGithubStatus("reconnect");
        return;
      }

      setGithubStatus(
        response.ok ? "connected" : "reconnect"
      );
    } catch {
      if (mounted) {
        setGithubStatus("reconnect");
      }
    }
  }

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(
    (_event, session) => {
      void checkConnection(session);
    }
  );

  supabase.auth.getSession().then(({ data, error }) => {
    if (!mounted) return;

    if (error) {
      setGithubStatus("reconnect");
      return;
    }

    void checkConnection(data.session);
  });

  return () => {
    mounted = false;
    subscription.unsubscribe();
  };
}, []);
useEffect(() => {
  const supabase = createClient();

  const loadProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return;

    const metadata = user.user_metadata ?? {};

    setDeveloperProfile({
      name:
        metadata.user_name ||
        metadata.preferred_username ||
        metadata.name ||
        "Developer",
      email: user.email || "",
      avatar: metadata.avatar_url || "",
    });
  };

  void loadProfile();
}, []);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepositoryId, setSelectedRepositoryId] = useState<number | null>(null);
  const [savingRepositoryId, setSavingRepositoryId] = useState<number | null>(null);
  const [selectionError, setSelectionError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsDialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [settingsOpen]);

  useEffect(() => {
    if (!settingsOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    settingsDialogRef.current?.focus();

    return () => {
      previouslyFocused?.focus?.();
    };
  }, [settingsOpen]);
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [recentActivity, setRecentActivity] = useState<ActivityEntry[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState("");
  const [activityFilter, setActivityFilter] = useState<"all" | "analysis" | "github">("all");
  const [activitySort, setActivitySort] = useState<"newest" | "oldest">("newest");
  const [activityReload, setActivityReload] = useState(0);
  const [repoError, setRepoError] = useState("");
  const [fileNavigationRequest, setFileNavigationRequest] =
  useState<{
    path: string;
    requestId: number;
  } | null>(null);
  const [analysisResult, setAnalysisResult] =
    useState<AnalysisResult | null>(null);
  const [analyzingRepo, setAnalyzingRepo] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearchIndex, setActiveSearchIndex] = useState(0);

useEffect(() => {
  if (!searchOpen) return;

  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  return () => {
    document.body.style.overflow = previousOverflow;
  };
}, [searchOpen]);
useEffect(() => {
  let mounted = true;

  async function loadRecentActivity() {
    try {
      setActivityError("");

      const response = await fetch("/api/github/activity?locale=" + locale, {
        cache: "no-store",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to load GitHub activity."
        );
      }

      if (mounted) {
        setRecentActivity((current) => {
          const localActivities = current.filter((item) => item.type === "Analysis");
          const githubActivities = (data.activities ?? []).filter(
            (item: ActivityEntry) => !localActivities.some((localItem) => localItem.id === item.id)
          );
          return [...localActivities, ...githubActivities]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 20);
        });
      }
    } catch (error) {
      if (mounted) {
        setActivityError(
          error instanceof Error
            ? error.message
            : "Unable to load GitHub activity."
        );
      }
    } finally {
      if (mounted) {
        setActivityLoading(false);
      }
    }
  }

  void loadRecentActivity();

  return () => {
    mounted = false;
  };
}, [locale, activityReload]);
  useEffect(() => {
    async function loadRepositories() {
      try {
        const response = await fetch("/api/github/repos");

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(
            data.error || `Repository loading failed: ${response.status}`
          );
        }

        const data = await response.json();
        setRepositories(data.repositories ?? []);
      } catch (error) {
        setRepoError(
          error instanceof Error
            ? error.message
            : "An unexpected error occurred."
        );
      } finally {
        setLoadingRepos(false);
      }
    }

    loadRepositories();
  }, []);
  useEffect(() => {
  async function loadSelectedRepository() {
    const supabase = createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) return;

    const { data, error } = await supabase
      .from("selected_repositories")
      .select("repo_id")
      .maybeSingle();

    if (error) {
      console.error("Selected repository loading error:", error);
      setSelectionError("Saved repository could not be loaded.");
      return;
    }

    setSelectedRepositoryId(data?.repo_id ?? null);
  }

  void loadSelectedRepository();
}, []);
  useEffect(() => {
  function handleKeyDown(event: KeyboardEvent) {
if (
  (event.ctrlKey || event.metaKey) &&
  event.key.toLowerCase() === "k" &&
  !settingsOpen
) {
  event.preventDefault();

  setSearchOpen((current) => {
    if (!current) {
      setActiveSearchIndex(0);
    }

    return !current;
  });
}

    if (event.key === "Escape") {
      if (searchOpen) {
        setSearchOpen(false);
      } else if (settingsOpen) {
        setSettingsOpen(false);
      }
    }
  }

  window.addEventListener("keydown", handleKeyDown);

  return () => {
    window.removeEventListener("keydown", handleKeyDown);
  };
}, [searchOpen, settingsOpen]);
  async function selectRepository(repo: Repository) {
  setSavingRepositoryId(repo.id);
  setSelectionError("");

  try {
    const supabase = createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      throw new Error("Please sign in before selecting a repository.");
    }

    const { error } = await supabase
      .from("selected_repositories")
      .upsert(
        {
          user_id: user.id,
          repo_id: repo.id,
          name: repo.name,
          full_name: repo.fullName,
          description: repo.description,
          url: repo.url,
          language: repo.language,
          default_branch: repo.defaultBranch,
          is_private: repo.isPrivate,
          selected_at: new Date().toISOString(),
        },
        {
          onConflict: "user_id",
        }
      );

    if (error) {
      throw error;
    }

    setSelectedRepositoryId(repo.id);

    if (analysisResult?.repository !== repo.fullName) {
      setAnalysisResult(null);
      setFileNavigationRequest(null);
    }

    setAnalysisError("");
  } catch (error) {
    console.error("Repository selection error:", error);

    setSelectionError(
      error instanceof Error
        ? error.message
        : "Repository could not be saved."
    );
  } finally {
    setSavingRepositoryId(null);
  }
}
const navigateToFile = useCallback((filePath: string) => {
  setFileNavigationRequest((current) => ({
    path: filePath,
    requestId: (current?.requestId ?? 0) + 1,
  }));

  document.getElementById("files")?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}, []);
  async function runAnalysis(repo: Repository) {
    setAnalyzingRepo(repo.fullName);
    setAnalysisError("");
    setAnalysisResult(null);

    try {
      const response = await fetch("/api/github/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
body: JSON.stringify({
  owner: repo.fullName.split("/")[0],
  repo: repo.name,
  branch: repo.defaultBranch,
}),
      });

const data = await response.json().catch(() => ({}));

if (!response.ok) {
  throw new Error(
    data.error || `Analysis failed (${response.status}).`
  );
}

if (!data.repository || !data.dependencyGraph || !data.summary) {
  throw new Error("The analysis response is incomplete.");
}

setAnalysisResult(data);
setRecentActivity((current) => [
  {
    id: `${data.repository}-${data.analyzedAt}`,
    type: "Analysis",
    repository: data.repository,
    title: "Repository analysis completed",
    description: "Local repository analysis",
    url: null,
    createdAt: data.analyzedAt,
    totalFiles: data.summary.totalFiles,
    totalComponents: data.summary.totalComponents,
  },
  ...current,
].slice(0, 20));
    } catch (error) {
      setAnalysisError(
        error instanceof Error
          ? error.message
          : "An unexpected error occurred."
      );
    } finally {
      setAnalyzingRepo("");
    }
  }


const searchResults = useMemo(() => [
  ...repositories.map((repo) => ({
    label: repo.name,
    description: `Repository · ${repo.fullName}`,
    target: `repository-${repo.id}`,
    kind: "repository",
    filePath: null,
  })),

  ...(analysisResult?.files ?? []).map((file) => ({
    label: file.path,
    description: `File · ${file.lines} lines`,
    target: "files",
    kind: "file",
    filePath: file.path,
  })),

  ...(analysisResult?.components ?? []).map((component) => ({
    label: component.name,
    description: `Component · ${component.file}`,
    target: "files",
    kind: "component",
    filePath: component.file,
  })),
].filter((item) => {
  const query = searchQuery.trim().toLowerCase();

  if (!query) return true;

  return (
    item.label.toLowerCase().includes(query) ||
    item.description.toLowerCase().includes(query)
  );
}).slice(0, 10), [repositories, analysisResult, searchQuery]);
const activateSearchResult = useCallback(
  (result: (typeof searchResults)[number]) => {
    setSearchOpen(false);

    const filePath = result.filePath;

    if (filePath) {
      window.setTimeout(() => {
        navigateToFile(filePath);
      }, 100);

      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(result.target)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 100);
  },
  [navigateToFile]
);

useEffect(() => {
  if (!searchOpen) return;

  function handleSearchNavigation(event: KeyboardEvent) {
    if (!searchResults.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();

      setActiveSearchIndex((current) =>
        (current + 1) % searchResults.length
      );
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      setActiveSearchIndex((current) =>
        (current - 1 + searchResults.length) % searchResults.length
      );
    }

    if (event.key === "Enter") {
      event.preventDefault();

      const result = searchResults[activeSearchIndex];

      if (result) {
        activateSearchResult(result);
      }
    }
  }

  window.addEventListener("keydown", handleSearchNavigation);

  return () => {
    window.removeEventListener("keydown", handleSearchNavigation);
  };
}, [searchOpen, searchResults, activeSearchIndex, activateSearchResult]);
const totalFindings = analysisResult
  ? analysisResult.codeHealth.largeFiles.length +
    analysisResult.codeHealth.highComplexityFiles.length +
    analysisResult.codeHealth.unusedFiles.length +
    analysisResult.codeHealth.syntaxErrors.reduce(
      (sum, item) => sum + item.errors.length,
      0
    ) +
    analysisResult.unresolvedImports.length +
    analysisResult.circularDependencies.length
  : 0;

const dashboardStats: {
  label: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  color: string;
  background: string;
}[] = [
  {
    label: t("Total Files"),
    value: analysisResult ? formatNumber(analysisResult.summary.totalFiles) : "—",
    description: analysisResult
      ? t("{count} lines analyzed", { count: formatNumber(analysisResult.summary.totalLines) })
      : t("Awaiting analysis"),
    icon: FileCode2,
    color: "text-[#8ba5ff]",
    background: "bg-[#7595f5]/10",
  },
  {
    label: t("Dependencies"),
    value: analysisResult ? formatNumber(analysisResult.summary.totalDependencies) : "—",
    description: analysisResult
      ? t("{internal} internal · {external} external", {
          internal: formatNumber(analysisResult.dependencyGraph.edges.length),
          external: formatNumber(analysisResult.externalDependencies.length),
        })
      : t("Awaiting analysis"),
    icon: GitFork,
    color: "text-[#55c2d8]",
    background: "bg-[#55c2d8]/10",
  },
  {
    label: t("Components"),
    value: analysisResult ? formatNumber(analysisResult.summary.totalComponents) : "—",
    description: analysisResult
      ? t("{count} components detected", { count: formatNumber(analysisResult.components.length) })
      : t("Awaiting analysis"),
    icon: Boxes,
    color: "text-[#b69cff]",
    background: "bg-[#b69cff]/10",
  },
  {
    label: t("Findings"),
    value: analysisResult ? formatNumber(totalFindings) : "—",
    description: analysisResult
      ? t("{count} files with syntax errors", { count: formatNumber(analysisResult.summary.filesWithErrors) })
      : t("Awaiting analysis"),
    icon: CircleAlert,
    color: "text-[#e7a64b]",
    background: "bg-[#e7a64b]/10",
  },
];

  const selectedRepository =
    repositories.find((repository) => repository.id === selectedRepositoryId) ?? null;

  const filteredRecentActivity = useMemo(() => recentActivity
    .filter((item) => activityFilter === "all" ||
      (activityFilter === "analysis" && item.type === "Analysis") ||
      (activityFilter === "github" && item.type !== "Analysis"))
    .sort((a, b) => activitySort === "newest"
      ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [recentActivity, activityFilter, activitySort]);

  return (
    <div className="app-shell min-h-screen bg-[#10141c] text-[#edf1f7]">
      <aside className="app-sidebar fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-[#283241] bg-[#141a24] lg:flex">
        <div className="app-brand flex h-[82px] items-center gap-3 border-b border-[#283241] px-6">
          <Image src="/brand-mark.svg" alt="" width={42} height={42} priority className="app-brand-mark" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight">RepoLens</h1>
              <span className="version-pill">v0.1.0</span>
            </div>
            <p className="text-[10px] tracking-[0.16em] text-[#8994a7]">{t("CODE INTELLIGENCE")}</p>
          </div>
        </div>

        <div className="border-b border-[#283241] p-4">
<button
onClick={() => {
  setSearchQuery("");
  setActiveSearchIndex(0);
  setSearchOpen(true);
}}
  className="flex w-full items-center gap-3 rounded-xl border border-[#344052] bg-[#1b2330] p-3 text-left transition hover:border-[#7595f5] hover:bg-[#222c3b]"
>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#7595f5]/15 text-[#8ba5ff]">
              <FolderGit2 size={19} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[#8994a7]">{t("Current workspace")}</p>
              <p className="truncate text-sm font-semibold">{t("My Projects")}</p>
            </div>
            <ChevronDown size={15} className="text-[#8994a7]" />
          </button>
        </div>

<nav className="app-sidebar-nav flex-1 space-y-8 overflow-y-auto px-4 py-6">
  {navigation.map((group) => (
    <div key={group.title}>
      <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.16em] text-[#687589]">
        {t(group.title)}
      </p>

      <div className="space-y-1">
        {group.items.map((item) => {
          const Icon = item.icon ?? Activity;

          return (
            <a
              key={item.label}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                item.active
                  ? "bg-[#7595f5]/15 font-medium text-[#9bb2ff]"
                  : "text-[#8994a7] hover:bg-[#202938] hover:text-white"
              }`}
            >
              <Icon size={18} />
              {t(item.label)}

              {item.active && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#7595f5]" />
              )}
            </a>
          );
        })}
      </div>
    </div>
  ))}
</nav>
<div className="border-t border-[#283241] p-4">
  <button
    onClick={() => {
      setSettingsTab("account");
      setSettingsOpen(true);
    }}
    className="mb-3 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-[#8994a7] transition hover:bg-[#202938] hover:text-white"
  >
    <Settings2 size={18} />
    {t("Settings")}
    <ArrowUpRight size={14} className="ml-auto opacity-50" />
  </button>

</div>
</aside>
      <nav className="mobile-nav lg:hidden" aria-label="Primary navigation">
        {navigation.flatMap((group) => group.items).map((item) => {
          const Icon = item.icon ?? Activity;
          return (
            <a key={item.label} href={item.href} className={item.active ? "mobile-nav-item is-active" : "mobile-nav-item"}>
              <Icon size={17} />
              <span>{t(item.label)}</span>
            </a>
          );
        })}
        <button type="button" className="mobile-nav-item" onClick={() => { setSettingsTab("account"); setSettingsOpen(true); }}>
          <Settings2 size={17} /><span>{t("Settings")}</span>
        </button>
      </nav>
<main className="app-main min-w-0 lg:ml-64">
<header className="app-topbar flex h-[76px] w-full items-center justify-between border-b border-[#283241] px-5 sm:px-8">
  <div className="topbar-context hidden md:flex">
    <span>{t("Workspace overview")}</span>
    <span className="topbar-separator">/</span>
    <strong>{t("Dashboard")}</strong>
  </div>

{settingsOpen && typeof document !== "undefined" && createPortal(
  <div
    className="settings-backdrop fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-3 backdrop-blur-sm sm:p-6"
    role="presentation"
    onClick={(event) => {
      if (event.target === event.currentTarget) setSettingsOpen(false);
    }}
  >
    <div
      ref={settingsDialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-dialog-title"
      tabIndex={-1}
      className="settings-dialog flex min-h-0 max-h-[calc(100dvh-24px)] w-full max-w-4xl overflow-hidden rounded-2xl border shadow-2xl sm:max-h-[88vh]"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
    >
      {/* Sidebar */}
      <div className="settings-sidebar hidden w-60 shrink-0 border-r p-5 sm:flex sm:flex-col">
        <div className="mb-8">
          <h2 id="settings-dialog-title" className="text-lg font-semibold text-white">{t("Settings")}</h2>
          <p className="mt-1 text-xs text-[#8994a7]">
              {t("Public and private repositories from your GitHub account.")}
          </p>
        </div>

        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#687589]">
          {t("Preferences")}
        </p>

        {[
          { id: "account", label: t("Account"), icon: ShieldCheck },
          { id: "application", label: t("Application"), icon: Settings2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = settingsTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() =>
                setSettingsTab(item.id as "account" | "application")
              }
              className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                active
                  ? "bg-[#25334d] text-[#91aaff]"
                  : "text-[#8994a7] hover:bg-[#202938] hover:text-white"
              }`}
            >
              <Icon size={17} />
              {item.label}
            </button>
          );
        })}

        <div className="mt-8 border-t border-[#283241] pt-5">
          <p className="text-xs text-[#687589]">RepoLens</p>
          <p className="mt-1 text-xs text-[#8994a7]">
            {t("Code Intelligence Platform")}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Header */}
        <div className="settings-header flex shrink-0 items-center justify-between border-b px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <h3 className="text-base font-semibold text-white">
              {settingsTab === "account" ? t("Account") : t("Application")}
            </h3>
            <p className="mt-1 text-xs text-[#8994a7]">
              {settingsTab === "account"
                ? t("Manage your connected account.")
                : t("RepoLens application information.")}
            </p>
          </div>

          <button
            onClick={() => setSettingsOpen(false)}
            className="rounded-lg border border-[#344052] px-3 py-2 text-xs text-[#8994a7] transition hover:bg-[#202938] hover:text-white"
          >
            {t("Close")}
          </button>
        </div>

        {/* Settings Content */}
        <div className="settings-content min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {/* Mobile Navigation */}
          <div className="mb-5 grid grid-cols-2 gap-2 sm:hidden">
            {[
              { id: "account", label: t("Account") },
              { id: "application", label: t("Application") },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() =>
                  setSettingsTab(item.id as "account" | "application")
                }
                className={`rounded-lg px-2 py-2 text-xs transition ${
                  settingsTab === item.id
                    ? "bg-[#25334d] text-[#91aaff]"
                    : "border border-[#283241] text-[#8994a7] hover:bg-[#202938]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Account */}
          {settingsTab === "account" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#283241] bg-[#10141c] p-5">
                <div className="mb-5">
                  <h4 className="text-sm font-semibold text-white">
                    {t("Connected Account")}
                  </h4>
                  <p className="mt-1 text-xs text-[#8994a7]">
                    {t("Your currently authenticated account.")}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#344052] bg-[#25334d]">
                    {developerProfile.avatar ? (
                      <Image src={developerProfile.avatar} alt={t("Profile")} width={56} height={56} unoptimized className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xl font-semibold text-[#a9bcff]">
                        {developerProfile.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {developerProfile.name}
                    </p>
                    <p className="mt-1 truncate text-xs text-[#8994a7]">
                      {developerProfile.email || t("Email unavailable")}
                    </p>
<div className="mt-3">
  {githubStatus === "loading" && (
    <span className="inline-flex items-center gap-2 text-xs text-[#8994a7]">
      <span className="h-2 w-2 animate-pulse rounded-full bg-[#8994a7]" />
      {t("Checking...")}
    </span>
  )}

  {githubStatus === "connected" && (
    <span className="inline-flex items-center gap-2 text-xs text-[#48b99a]">
      <span className="h-2 w-2 rounded-full bg-[#48b99a]" />
      {t("Connected")}
    </span>
  )}

  {githubStatus === "disconnected" && (
    <span className="inline-flex items-center gap-2 text-xs text-[#e17887]">
      <span className="h-2 w-2 rounded-full bg-[#e17887]" />
      {t("Not connected")}
    </span>
  )}

  {githubStatus === "reconnect" && (
    <span className="inline-flex items-center gap-2 text-xs text-[#e5ae62]">
      <span className="h-2 w-2 rounded-full bg-[#e5ae62]" />
      {t("Reconnect required")}
    </span>
  )}
</div>
                    
                  
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#283241] bg-[#10141c] p-5">
                <div className="ml-auto flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#25334d]">
                    <GitBranch size={19} className="text-[#8ba5ff]" />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-white">
                      {t("GitHub Integration")}
                    </p>
                    <p className="mt-1 text-xs text-[#8994a7]">
                      {t("Manage your GitHub connection from the dashboard.")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Application */}
          {settingsTab === "application" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#283241] bg-[#10141c] p-5">
                <div className="flex items-center gap-3">
                  <Boxes size={21} className="text-[#8ba5ff]" />
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      RepoLens
                    </h4>
                    <p className="mt-1 text-xs text-[#8994a7]">
                      {t("Code Intelligence Platform")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#283241] bg-[#10141c] p-5">
                <h4 className="text-sm font-semibold text-white">
                  {t("Analysis Engine")}
                </h4>
                <p className="mt-2 text-xs leading-6 text-[#8994a7]">
                  {t("Static repository analysis for JavaScript, JSX, TypeScript and TSX projects.")}
                </p>
              </div>
              <div className="rounded-xl border border-[#283241] bg-[#10141c] p-5">
                <h4 className="text-sm font-semibold text-white">{t("Language")}</h4>
                <p className="mt-1 text-xs leading-5 text-[#8994a7]">{t("Choose the language used across the entire RepoLens interface.")}</p>
                <div className="mt-4"><LocaleSwitcher full /></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  </div>,
  document.body
)}

<div className="flex items-center gap-2 sm:gap-3">
  <LocaleSwitcher />
<button
  onClick={() => {
    setSearchQuery("");
    setSearchOpen(true);
  }}
  className="hidden h-9 items-center gap-2 rounded-lg border border-[#283241] px-3 text-xs text-[#8994a7] transition hover:border-[#7595f5] hover:bg-[#1b2330] hover:text-white sm:flex"
>
  <Search size={14} />
  {t("Search")}
  <span className="rounded border border-[#344052] px-1.5 py-0.5 text-[10px]">Ctrl K</span>
</button>
            <GitHubConnectButton />
          </div>
  </header>


        <div className="app-content mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8">
          {/* Workspace introduction */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-3 flex items-center gap-2 text-xs text-[#8994a7]">
                <span className="h-2 w-2 rounded-full bg-[#48b99a]" />
                {t("Workspace overview")}
              </div>

              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t("Welcome to RepoLens")}
              </h2>

              <p className="mt-2 text-sm text-[#8994a7]">
                {t("Understand your codebase. See the structure behind your code.")}
              </p>
            </div>

            <div className="flex w-fit items-center gap-2 rounded-lg border border-[#344052] px-4 py-2.5 text-sm text-[#8994a7]">
              <Activity size={16} />
              {analysisResult ? t("Analysis completed") : t("No analysis yet")}
            </div>
          </section>

          {/* Dashboard statistics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
{dashboardStats.map((stat) => {
  const Icon = stat.icon || Activity;

  return (


                <div
                  key={stat.label}
                  className="rounded-xl border border-[#283241] bg-[#171d28] p-5 transition hover:border-[#46546a]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#8994a7]">
                      {stat.label}
                    </span>

                    <div className={`rounded-lg p-2 ${stat.background} ${stat.color}`}>
                      <Icon size={18} />
                    </div>
                  </div>

                  <p className="mt-5 text-3xl font-bold tabular-nums">
                    {stat.value}
                  </p>

                  <p className="mt-2 text-xs text-[#687589]">
                    {analysisResult
                      ? stat.description
                      : "Awaiting analysis"}
                  </p>
                </div>
              );
            })}
          </section>


{/* Repository list */}
<section id="repositories" className="space-y-4">
  <div className="flex items-center justify-between">
    <div>
      <h3 className="text-lg font-semibold">{t("Your Repositories")}</h3>
      <p className="mt-1 text-xs text-[#8994a7]">
        {t("Configure your RepoLens workspace.")}
      </p>
    </div>

    <span className="rounded-lg border border-[#283241] bg-[#171d28] px-3 py-1.5 text-xs text-[#8994a7]">
      {t("{count} repositories", { count: formatNumber(repositories.length) })}
    </span>
  </div>

  {selectionError && (
    <div className="rounded-xl border border-[#e17887]/30 bg-[#e17887]/5 p-4 text-xs text-[#e17887]">
      {t(selectionError)}
    </div>
  )}

  {loadingRepos ? (
    <div className="rounded-xl border border-[#283241] bg-[#171d28] p-8 text-center text-sm text-[#8994a7]">
      {t("Loading repositories...")}
    </div>
  ) : repoError ? (
    <div className="rounded-xl border border-[#e17887]/30 bg-[#e17887]/5 p-6 text-sm text-[#e17887]">
      {t(repoError)}
    </div>
  ) : repositories.length === 0 ? (
    <div className="rounded-xl border border-dashed border-[#344052] p-8 text-center text-sm text-[#8994a7]">
      {t("No repositories found.")}
    </div>
  ) : (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {repositories.map((repo) => (
        <div
          id={`repository-${repo.id}`}
          key={repo.id}
          className="group rounded-xl border border-[#283241] bg-[#171d28] p-5 transition hover:border-[#465b91] hover:bg-[#1b2330]"
        >
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#7595f5]/10 text-[#8ba5ff]">
              <FolderGit2 size={20} />
            </div>

            <a
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#687589] transition hover:text-white"
              title="Open on GitHub"
            >
              <ArrowUpRight size={17} />
            </a>
          </div>

          <h4 className="mt-4 font-semibold text-white transition group-hover:text-[#9bb2ff]">
            {repo.name}
          </h4>

          <span
            className={`mt-2 inline-flex rounded-md px-2 py-1 text-[10px] font-medium ${
              repo.isPrivate
                ? "border border-[#e7a64b]/25 bg-[#e7a64b]/10 text-[#e7a64b]"
                : "border border-[#48b99a]/25 bg-[#48b99a]/10 text-[#48b99a]"
            }`}
          >
            {repo.isPrivate ? t("Private") : t("Public")}
          </span>

          <p className="mt-2 min-h-10 text-xs leading-5 text-[#8994a7]">
            {repo.description || t("No description provided.")}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#283241] pt-4 text-xs text-[#8994a7]">
            <span className="flex items-center gap-1.5">
              <Code2 size={14} />
              {repo.language || t("Unknown")}
            </span>

            <span className="flex items-center gap-1.5">
              <GitBranch size={14} />
              {repo.defaultBranch}
            </span>

            <span className="flex items-center gap-1.5">
              <GitFork size={14} />
              {repo.forks}
            </span>
          </div>

          <p className="mt-3 text-[11px] text-[#687589]">
            {t("Updated {date}", { date: formatDate(repo.updatedAt) })}
          </p>

          <button
            onClick={() => selectRepository(repo)}
            disabled={savingRepositoryId !== null}
            className={`mt-5 flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              selectedRepositoryId === repo.id
                ? "border-[#48b99a]/40 bg-[#48b99a]/10 text-[#48b99a]"
                : "border-[#344052] bg-[#202938] text-[#c4ccda] hover:border-[#7595f5] hover:text-white"
            }`}
          >
            {savingRepositoryId === repo.id
              ? t("Saving...")
              : selectedRepositoryId === repo.id
                ? t("✓ Selected Repository")
                : t("Select Repository")}
          </button>

          <button
            onClick={() => runAnalysis(repo)}
            disabled={analyzingRepo !== "" || loadingRepos}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#465b91] bg-[#7595f5]/10 px-4 py-2.5 text-xs font-semibold text-[#a7bbff] transition hover:bg-[#7595f5]/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analyzingRepo === repo.fullName ? (
              <>
                <Activity size={14} className="animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                {t("Analyze Repository")}
                <ArrowUpRight size={14} />
              </>
            )}
          </button>
        </div>
      ))}
    </div>
  )}
</section>


          {/* Analysis error */}
          {analysisError && (
            <section className="rounded-xl border border-[#e17887]/30 bg-[#e17887]/5 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#e17887]">
                <CircleAlert size={18} />
                {t("Analysis failed")}
              </div>

              <p className="mt-2 text-xs text-[#8994a7]">
                {t(analysisError)}
              </p>
            </section>
          )}

          {/* Analysis result */}
          {analysisResult && (
            <section className="space-y-5 rounded-xl border border-[#283241] bg-[#171d28] p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#48b99a]" />
                    <span className="text-xs font-semibold text-[#48b99a]">
                      {t("ANALYSIS COMPLETED")}
                    </span>
                  </div>


<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
  <div>
    <h3 className="mt-2 text-xl font-bold">
      {analysisResult.repository}
    </h3>

    <p className="mt-1 text-xs text-[#8994a7]">
      {t("Branch")}: {analysisResult.branch}
    </p>
  </div>
</div>


                </div>

                <span className="text-xs text-[#687589]">
                  {formatDateTime(analysisResult.analyzedAt)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
                {[
                  [t("Files"), analysisResult.summary.totalFiles],
                  [t("Lines"), analysisResult.summary.totalLines],
                  [t("Imports"), analysisResult.summary.totalImports],
                  [t("Components"), analysisResult.summary.totalComponents],
                  [t("Parse Errors"), analysisResult.summary.filesWithErrors],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-[#283241] bg-[#10141c] p-4"
                  >
                    <p className="text-xs text-[#8994a7]">{label}</p>
                    <p className="mt-2 text-2xl font-bold">{value}</p>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="mb-3 font-semibold">{t("Detected components")}</h4>

                {analysisResult.components.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {analysisResult.components.map((component) => (
                      <span
                        key={`${component.file}-${component.name}`}
                        className="rounded-lg border border-[#344052] bg-[#202938] px-3 py-2 text-xs text-[#a7bbff]"
                      >
                        {component.name}
                        <span className="ml-2 text-[#687589]">
                          {component.file}
                        </span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#8994a7]">
                    {t("No React components detected.")}
                  </p>
                )}
              </div>

              <div id="analyzed-files">
                <h4 className="mb-3 font-semibold">{t("Analyzed Files")}</h4>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#283241] text-[#8994a7]">
                        <th className="px-3 py-3">{t("File")}</th>
                        <th className="px-3 py-3">{t("Lines")}</th>
                        <th className="px-3 py-3">{t("Imports")}</th>
                        <th className="px-3 py-3">{t("Components")}</th>
                        <th className="px-3 py-3">{t("Status")}</th>
                      </tr>
                    </thead>

                    <tbody>
                      {analysisResult.files.map((file) => (
                        <tr
                          key={file.path}
                          className="border-b border-[#283241]/70"
                        >
                          <td className="px-3 py-3 font-medium text-white">
                            {file.path}
                          </td>
                          <td className="px-3 py-3 text-[#8994a7]">
                            {file.lines}
                          </td>
                          <td className="px-3 py-3 text-[#8994a7]">
                            {file.imports.length}
                          </td>
                          <td className="px-3 py-3 text-[#8994a7]">
                            {file.components.length}
                          </td>
                          <td className="px-3 py-3">
                            {file.hasErrors ? (
                              <span className="text-[#e17887]">
                                {t("Parse error")}
                              </span>
                            ) : (
                              <span className="text-[#48b99a]">{t("Parsed")}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

{/* Architecture Explorer */}
<section
  id="architecture"
  className="scroll-mt-24 space-y-5 rounded-xl border border-[#283241] bg-[#171d28] p-6"
>
  <div>
    <div className="flex items-center gap-2">
      <Network size={19} className="text-[#8ba5ff]" />
      <h3 className="text-lg font-semibold">
        {t("Architecture Explorer")}
      </h3>
    </div>

    <p className="mt-2 text-xs text-[#8994a7]">
      {t("Explore file dependencies and understand how your repository is connected.")}
    </p>
  </div>

  {analysisResult ? (
    <ArchitectureExplorer
      key={`${analysisResult.repository}:${analysisResult.branch}:${analysisResult.commitSha}`}
      nodes={analysisResult.dependencyGraph.nodes}
      edges={analysisResult.dependencyGraph.edges}
      files={analysisResult.files}
    />
  ) : (
    <div className="rounded-lg border border-dashed border-[#344052] p-10 text-center">
      <Network size={28} className="mx-auto text-[#687589]" />

      <p className="mt-3 text-sm font-medium text-white">
        {t("Architecture not available yet")}
      </p>

      <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[#8994a7]">
        {t("Analyze a GitHub repository to visualize its file structure, dependencies and connections.")}
      </p>
    </div>
  )}
</section>


{/* File Explorer */}
<section
  id="files"
  className="scroll-mt-24 space-y-5 rounded-xl border border-[#283241] bg-[#171d28] p-6"
>
  <div>
    <div className="flex items-center gap-2">
      <FileCode2 size={19} className="text-[#8ba5ff]" />
      <h3 className="text-lg font-semibold">{t("File Explorer")}</h3>
    </div>

    <p className="mt-2 text-xs text-[#8994a7]">
      {t("Browse your repository and inspect source code.")}
    </p>
  </div>

  {analysisResult ? (
    <FileExplorer
      key={`${analysisResult.repository}:${analysisResult.commitSha}`}
      owner={analysisResult.repository.split("/")[0]}
      repo={analysisResult.repository.split("/")[1]}
      treeSha={analysisResult.treeSha}
      files={analysisResult.files}
      repositoryTree={analysisResult.repositoryTree}
      fileNavigationRequest={fileNavigationRequest}
    />
  ) : githubStatus === "disconnected" ? (
    <FileExplorer
      owner="demo"
      repo="repolens-starter"
      files={[]}
      repositoryTree={[]}
      demo
    />
  ) : (
    <div className="rounded-xl border border-dashed border-[#344052] bg-[#131923] px-6 py-12 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[#344052] bg-[#202938] text-[#8ba5ff]">
        <Files size={25} />
      </div>
      <h4 className="mt-4 text-sm font-semibold text-[#edf1f7]">Repository analysis required</h4>
      <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[#8994a7]">
        Select a GitHub repository and analyze it before browsing its files.
        Once analysis is complete, the file tree and source viewer will appear here.
      </p>
      {githubStatus === "loading" ? (
        <p className="mt-5 text-xs text-[#8994a7]">Checking GitHub connection...</p>
      ) : githubStatus === "reconnect" ? (
        <p className="mt-5 text-xs text-[#e7a64b]">Reconnect your GitHub account from the header to continue.</p>
      ) : selectedRepository ? (
        <div className="mt-6 flex flex-col items-center gap-3">
          <p className="text-xs text-[#aeb9ca]">Selected repository: <span className="font-semibold text-white">{selectedRepository.fullName}</span></p>
          <button
            onClick={() => void runAnalysis(selectedRepository)}
            disabled={analyzingRepo !== ""}
            className="inline-flex items-center gap-2 rounded-lg border border-[#465b91] bg-[#7595f5]/15 px-5 py-2.5 text-xs font-semibold text-[#a7bbff] transition hover:bg-[#7595f5]/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analyzingRepo === selectedRepository.fullName ? (
              <><Activity size={14} className="animate-spin" />{t("Analyzing repository...")}</>
            ) : (
              <>{t("Analyze selected repository")}<ArrowUpRight size={14} /></>
            )}
          </button>
        </div>
      ) : (
        <button
          onClick={() => document.getElementById("repositories")?.scrollIntoView({ behavior: "smooth", block: "start" })}
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-[#465b91] bg-[#7595f5]/15 px-5 py-2.5 text-xs font-semibold text-[#a7bbff] transition hover:bg-[#7595f5]/25"
        >{t("Select a repository")}<ArrowUpRight size={14} /></button>
      )}
    </div>
  )}
</section>

          {/* Code Health */}
         <section id="code-health" className="scroll-mt-24 space-y-5">
  {analysisResult ? (
<CodeHealth
  codeHealth={analysisResult.codeHealth}
  unresolvedImports={analysisResult.unresolvedImports}
  circularDependencies={analysisResult.circularDependencies}
  onGoToFile={navigateToFile}
/>
  ) : (
    <div className="rounded-2xl border border-[#283241] bg-[#171d28] p-8 text-center">
      <ShieldCheck className="mx-auto h-10 w-10 text-[#7595f5]" />
      <h2 className="mt-4 text-lg font-semibold text-[#edf1f7]">
        {t("Code Health")}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#8994a7]">
{t("Complexity, dependency, unused file, and syntax findings will appear here after repository analysis.")}
      </p>
    </div>
  )}
</section>
{/* Impact Analysis */}
<section
  id="impact-analysis"
  className="space-y-5 rounded-xl border border-[#283241] bg-[#171d28] p-6"
>
  <div>
    <div className="flex items-center gap-2">
      <GitBranch size={19} className="text-[#8ba5ff]" />
      <h3 className="text-lg font-semibold">{t("Impact Analysis")}</h3>
    </div>

    <p className="mt-2 text-xs text-[#8994a7]">
      {t("Discover which files may be affected when you change a file in your repository.")}
    </p>
  </div>

  {analysisResult ? (
    <ImpactAnalysis
      key={`${analysisResult.repository}:${analysisResult.branch}:${analysisResult.commitSha}`}
      nodes={analysisResult.dependencyGraph.nodes}
      edges={analysisResult.dependencyGraph.edges}
    />
  ) : (
    <div className="rounded-lg border border-dashed border-[#344052] p-10 text-center">
      <GitBranch size={26} className="mx-auto text-[#687589]" />

      <p className="mt-3 text-sm font-medium">
        {t("Awaiting repository analysis")}
      </p>

      <p className="mt-2 text-xs text-[#8994a7]">
        {t("Analyze a GitHub repository to explore its file dependencies and potential impact.")}
      </p>
    </div>
  )}
</section>



{/* Recent Activity */}
<section className="rounded-xl border border-[#283241] bg-[#171d28] p-6">
  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
    <div>
      <div className="flex items-center gap-2">
        <h3 className="font-semibold">{t("Recent Activity")}</h3>
        <span className="activity-count">{formatNumber(recentActivity.length)}</span>
      </div>
      <p className="mt-1 text-xs text-[#8994a7]">
        {t("Latest GitHub and workspace events")}
      </p>
    </div>
    <div className="activity-toolbar">
      <button
        type="button"
        onClick={() => {
          setActivityLoading(true);
          setActivityReload((value) => value + 1);
        }}
        className="activity-refresh"
      >
        {t("Refresh")}
      </button>
      <label className="sr-only" htmlFor="activity-filter">{t("Filter activity")}</label>
      <select id="activity-filter" value={activityFilter} onChange={(event) => setActivityFilter(event.target.value as "all" | "analysis" | "github")}>
        <option value="all">{t("All activity")}</option>
        <option value="analysis">{t("Analysis")}</option>
        <option value="github">{t("GitHub")}</option>
      </select>
      <label className="sr-only" htmlFor="activity-sort">{t("Sort activity")}</label>
      <select id="activity-sort" value={activitySort} onChange={(event) => setActivitySort(event.target.value as "newest" | "oldest")}>
        <option value="newest">{t("Newest first")}</option>
        <option value="oldest">{t("Oldest first")}</option>
      </select>
    </div>
  </div>

  {activityLoading ? (
    <div className="mt-6 flex items-center justify-center gap-3 py-10 text-sm text-[#8994a7]">
      <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#7595f5] border-t-transparent" />
      {t("Loading recent activity...")}
    </div>
  ) : filteredRecentActivity.length > 0 ? (
    <div className="mt-6 divide-y divide-[#283241]">
      {filteredRecentActivity.map((item) => (
        <div
          key={item.id}
          className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              item.type === "Analysis"
                ? "bg-[#48b99a]/10 text-[#48b99a]"
                : "bg-[#7595f5]/10 text-[#7595f5]"
            }`}>
              {item.type === "Analysis" ? (
                <Code2 size={18} />
              ) : (
                <Activity size={18} />
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {t(item.title)}
              </p>

              <p className="mt-1 truncate text-xs text-[#8994a7]">
                {item.repository}
                {item.description ? " · " + t(item.description) : ""}
              </p>

              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs text-[#8ba5ff] transition hover:text-white"
                >
                  {t("View on GitHub")}
                  <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pl-[52px] text-xs text-[#8994a7] sm:pl-0">
            {item.type === "Analysis" && (
              <>
                <span>{t("{count} files", { count: formatNumber(item.totalFiles ?? 0) })}</span>
                <span>{t("{count} components detected", { count: formatNumber(item.totalComponents ?? 0) })}</span>
              </>
            )}

            <span className="text-[#687589]">
              {formatDateTime(item.createdAt)}
            </span>
          </div>
        </div>
      ))}
    </div>
  ) : (
    <div className="mt-6 flex flex-col items-center justify-center py-10 text-center">
      <div className="mb-3 rounded-xl bg-[#202938] p-3 text-[#8994a7]">
        <Code2 size={22} />
      </div>

      <p className="text-sm font-medium">{t("No activity yet")}</p>

      <p className="mt-1 text-xs text-[#8994a7]">
        {activityError
          ? t(activityError)
          : t("Your GitHub and repository analysis activity will appear here.")}
      </p>
    </div>
  )}
</section>



          <footer className="flex flex-col justify-between gap-2 border-t border-[#283241] pt-5 text-xs text-[#687589] sm:flex-row">
            <span>© 2026 RepoLens. {t("Built for developers.")}</span>

            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#48b99a]" />
              {t("Workspace ready")}
            </span>
          </footer>
        </div>
      </main>
 {searchOpen && createPortal(
  <div
    className="search-backdrop"
    onClick={() => setSearchOpen(false)}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search RepoLens"
      className="search-dialog"
      onClick={(event) => event.stopPropagation()}
    >
      {/* Header */}
      <div className="search-header">
        <div className="search-icon">
          <Search size={21} />
        </div>

        <div className="search-input-area">
          <span className="search-eyebrow">
            SEARCH WORKSPACE
          </span>

          <input
            autoFocus
            type="text"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setActiveSearchIndex(0);
            }}
            placeholder="Search repositories, files, components..."
            aria-label="Search repositories, files and components"
            aria-autocomplete="list"
            aria-controls="repo-search-results"
            aria-activedescendant={
              searchResults[activeSearchIndex]
                ? `search-result-${activeSearchIndex}`
                : undefined
            }
            className="search-input"
          />
        </div>

        <button
          className="search-close"
          onClick={() => setSearchOpen(false)}
          aria-label="Close search"
          title="Close search"
        >
          <X size={17} />
        </button>
      </div>

      {/* Results heading */}
      <div className="search-section-heading">
        <span>
          {searchQuery.trim() ? "SEARCH RESULTS" : "QUICK ACCESS"}
        </span>

        <span className="search-result-count">
          {searchResults.length} MATCHES
        </span>
      </div>

      {/* Results */}
      <div
        id="repo-search-results"
        className="search-results"
        role="listbox"
        aria-label="Search results"
      >
        {searchResults.length > 0 ? (
          searchResults.map((result, index) => {
            const ResultIcon =
              result.kind === "repository"
                ? FolderGit2
                : result.kind === "file"
                  ? FileCode2
                  : Boxes;

            return (
              <button
                id={`search-result-${index}`}
                key={`${result.target}-${result.label}-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeSearchIndex}
                data-search-result-type={result.kind}
                data-search-target={result.target}
                data-search-file={result.filePath ?? undefined}
                onMouseEnter={() => setActiveSearchIndex(index)}
                onClick={() => activateSearchResult(result)}
                className={`search-result ${
                  index === activeSearchIndex ? "is-active" : ""
                }`}
              >
                <div className={`search-result-icon ${result.kind}`}>
                  <ResultIcon size={19} />
                </div>

                <div className="search-result-content">
                  <span className="search-result-name">
                    {result.label}
                  </span>

                  <span className="search-result-description">
                    {result.description}
                  </span>
                </div>

                <span className="search-result-type">
                  {result.kind}
                </span>

                <ArrowUpRight
                  size={16}
                  className="search-result-arrow"
                />
              </button>
            );
          })
        ) : (
          <div className="search-empty">
            <div className="search-empty-icon">
              <Search size={24} />
            </div>

            <h4>No results found</h4>

            <p>
              Try searching with a different repository,
              file or component name.
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="search-footer">
        <div className="search-shortcuts">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd>
            <small>Navigate</small>
          </span>

          <span>
            <kbd>↵</kbd>
            <small>Open</small>
          </span>

          <span>
            <kbd>ESC</kbd>
            <small>Close</small>
          </span>
        </div>

        <span className="search-footer-brand">
          REPOLENS SEARCH
        </span>
      </div>
    </div>
  </div>,  document.body
)}
    </div>
  );
}
