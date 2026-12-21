"use client";

import { useEffect, useState } from "react";
import GitHubConnectButton from "@/components/GitHubConnectButton";
import ArchitectureExplorer from "@/components/ArchitectureExplorer";
import ImpactAnalysis from "@/components/ImpactAnalysis";
import FileExplorer from "@/components/FileExplorer";
import CodeHealth from "@/components/CodeHealth";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  BrainCircuit,
  ChevronDown,
  CircleAlert,
  Code2,
  FileCode2,
  FolderGit2,
  GitBranch,
  GitFork,
  LayoutDashboard,
  Network,
  Search,
  Settings2,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, href: "#dashboard", active: true },
      { label: "Architecture", icon: Network, href: "#architecture" },
      { label: "Files", href: "#files" },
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
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [repoError, setRepoError] = useState("");
  const [analysisResult, setAnalysisResult] =
    useState<AnalysisResult | null>(null);
  const [analyzingRepo, setAnalyzingRepo] = useState("");
  const [analysisError, setAnalysisError] = useState("");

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
      label: "Total Files",
      value: analysisResult?.summary.totalFiles ?? "—",
      description: "Files analyzed",
      icon: FileCode2,
      color: "text-[#8ba5ff]",
      background: "bg-[#7595f5]/10",
    },
    {
      label: "Dependencies",
      value: analysisResult?.summary.totalDependencies ?? "—",
      description: "Internal dependencies",
      icon: GitFork,
      color: "text-[#55c2d8]",
      background: "bg-[#55c2d8]/10",
    },
    {
      label: "Components",
      value: analysisResult?.summary.totalComponents ?? "—",
      description: "Detected components",
      icon: Boxes,
      color: "text-[#b69cff]",
      background: "bg-[#b69cff]/10",
    },
    {
      label: "Findings",
      value: analysisResult ? totalFindings : "—",
      description: "Code health findings",
      icon: CircleAlert,
      color: "text-[#e7a64b]",
      background: "bg-[#e7a64b]/10",
    },
  ];

  return (
    <div className="min-h-screen bg-[#10141c] text-[#edf1f7]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-[#283241] bg-[#141a24] lg:flex">
        <div className="flex h-[76px] items-center gap-3 border-b border-[#283241] px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7595f5]/15 text-[#8ba5ff]">
            <BrainCircuit size={23} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">RepoLens</h1>
            <p className="text-[11px] text-[#8994a7]">CODE INTELLIGENCE</p>
          </div>
        </div>

        <div className="border-b border-[#283241] p-4">
          <button className="flex w-full items-center gap-3 rounded-xl border border-[#344052] bg-[#1b2330] p-3 text-left transition hover:bg-[#222c3b]">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#7595f5]/15 text-[#8ba5ff]">
              <FolderGit2 size={19} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[#8994a7]">Current workspace</p>
              <p className="truncate text-sm font-semibold">My Projects</p>
            </div>
            <ChevronDown size={15} className="text-[#8994a7]" />
          </button>
        </div>

<nav className="flex-1 space-y-8 overflow-y-auto px-4 py-6">
  {navigation.map((group) => (
    <div key={group.title}>
      <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.16em] text-[#687589]">
        {group.title}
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
              {item.label}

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
          <a
            href="#dashboard"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#8994a7] transition hover:bg-[#202938] hover:text-white"
          >
            <Settings2 size={18} />
            Settings
          </a>

          <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#1b2330] p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#354a78] text-sm font-bold text-white">
              S
            </div>
            <div>
              <p className="text-sm font-semibold">Developer</p>
              <p className="text-xs text-[#8994a7]">Personal workspace</p>
            </div>
          </div>
        </div>
      </aside>

      <main id="dashboard" className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-[#283241] bg-[#10141c]/90 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 text-sm text-[#8994a7] sm:flex">
              <span>Workspace</span>
              <span>/</span>
            </div>
            <span className="text-sm font-semibold">Dashboard</span>
          </div>

          <div className="flex items-center gap-3">
            <button className="hidden h-9 items-center gap-2 rounded-lg border border-[#283241] px-3 text-xs text-[#8994a7] transition hover:bg-[#1b2330] sm:flex">
              <Search size={14} />
              Search
              <span className="rounded border border-[#344052] px-1.5 py-0.5 text-[10px]">
                ⌘ K
              </span>
            </button>
            <GitHubConnectButton />
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8">
          {/* Workspace introduction */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-3 flex items-center gap-2 text-xs text-[#8994a7]">
                <span className="h-2 w-2 rounded-full bg-[#48b99a]" />
                WORKSPACE OVERVIEW
              </div>

              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome to RepoLens
              </h2>

              <p className="mt-2 text-sm text-[#8994a7]">
                Understand your codebase. See the structure behind your code.
              </p>
            </div>

            <div className="flex w-fit items-center gap-2 rounded-lg border border-[#344052] px-4 py-2.5 text-sm text-[#8994a7]">
              <Activity size={16} />
              {analysisResult ? "Analysis completed" : "No analysis yet"}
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
                <h3 className="text-lg font-semibold">Your Repositories</h3>
                <p className="mt-1 text-xs text-[#8994a7]">
                  Public repositories from your GitHub account.
                </p>
              </div>

              <span className="rounded-lg border border-[#283241] bg-[#171d28] px-3 py-1.5 text-xs text-[#8994a7]">
                {repositories.length} repositories
              </span>
            </div>

            {loadingRepos ? (
              <div className="rounded-xl border border-[#283241] bg-[#171d28] p-8 text-center text-sm text-[#8994a7]">
                Loading repositories...
              </div>
            ) : repoError ? (
              <div className="rounded-xl border border-[#e17887]/30 bg-[#e17887]/5 p-6 text-sm text-[#e17887]">
                {repoError}
              </div>
            ) : repositories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#344052] p-8 text-center text-sm text-[#8994a7]">
                No public repositories found.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {repositories.map((repo) => (
                  <div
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

                    <p className="mt-2 min-h-10 text-xs leading-5 text-[#8994a7]">
                      {repo.description || "No description provided."}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#283241] pt-4 text-xs text-[#8994a7]">
                      <span className="flex items-center gap-1.5">
                        <Code2 size={14} />
                        {repo.language || "Unknown"}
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
                      Updated{" "}
                      {new Date(repo.updatedAt).toLocaleDateString("en-US")}
                    </p>

                    <button
                      onClick={() => runAnalysis(repo)}
                      disabled={analyzingRepo !== "" || loadingRepos}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-[#465b91] bg-[#7595f5]/10 px-4 py-2.5 text-xs font-semibold text-[#a7bbff] transition hover:bg-[#7595f5]/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {analyzingRepo === repo.fullName ? (
                        <>
                          <Activity size={14} className="animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          Analyze Repository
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
                Analysis failed
              </div>

              <p className="mt-2 text-xs text-[#8994a7]">
                {analysisError}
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
                      ANALYSIS COMPLETED
                    </span>
                  </div>

                  <h3 className="mt-2 text-xl font-bold">
                    {analysisResult.repository}
                  </h3>

                  <p className="mt-1 text-xs text-[#8994a7]">
                    Branch: {analysisResult.branch}
                  </p>
                </div>

                <span className="text-xs text-[#687589]">
                  {new Date(analysisResult.analyzedAt).toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
                {[
                  ["Files", analysisResult.summary.totalFiles],
                  ["Lines", analysisResult.summary.totalLines],
                  ["Imports", analysisResult.summary.totalImports],
                  ["Components", analysisResult.summary.totalComponents],
                  ["Parse Errors", analysisResult.summary.filesWithErrors],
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
                <h4 className="mb-3 font-semibold">Detected Components</h4>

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
                    No React components detected.
                  </p>
                )}
              </div>

              <div id="analyzed-files">
                <h4 className="mb-3 font-semibold">Analyzed Files</h4>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#283241] text-[#8994a7]">
                        <th className="px-3 py-3">File</th>
                        <th className="px-3 py-3">Lines</th>
                        <th className="px-3 py-3">Imports</th>
                        <th className="px-3 py-3">Components</th>
                        <th className="px-3 py-3">Status</th>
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
                                Parse error
                              </span>
                            ) : (
                              <span className="text-[#48b99a]">Parsed</span>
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
          {analysisResult && (
            <section
              id="architecture"
              className="space-y-5 rounded-xl border border-[#283241] bg-[#171d28] p-6"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Network size={19} className="text-[#8ba5ff]" />
                  <h3 className="text-lg font-semibold">
                    Architecture Explorer
                  </h3>
                </div>

                <p className="mt-2 text-xs text-[#8994a7]">
                  Explore file dependencies and understand how your repository is connected.
                </p>
              </div>

              <ArchitectureExplorer
                nodes={analysisResult.dependencyGraph.nodes}
                edges={analysisResult.dependencyGraph.edges}
                files={analysisResult.files}
              />
            </section>
          )}
          {/* File Explorer */}
{analysisResult && (
  <section
    id="files"
    className="space-y-5 rounded-xl border border-[#283241] bg-[#171d28] p-6"
  >
    <div>
      <div className="flex items-center gap-2">
        <FileCode2 size={19} className="text-[#8ba5ff]" />
        <h3 className="text-lg font-semibold">File Explorer</h3>
      </div>

      <p className="mt-2 text-xs text-[#8994a7]">
        Browse your repository and inspect source code.
      </p>
    </div>

<FileExplorer
  owner={analysisResult.repository.split("/")[0]}
  repo={analysisResult.repository.split("/")[1]}
  files={analysisResult.files}
  repositoryTree={analysisResult.repositoryTree}
/>
  </section>
)}
          {/* Code Health */}
         <section id="code-health" className="scroll-mt-24 space-y-5">
  {analysisResult ? (
    <CodeHealth
      codeHealth={analysisResult.codeHealth}
      unresolvedImports={analysisResult.unresolvedImports}
      circularDependencies={analysisResult.circularDependencies}
    />
  ) : (
    <div className="rounded-2xl border border-[#283241] bg-[#171d28] p-8 text-center">
      <ShieldCheck className="mx-auto h-10 w-10 text-[#7595f5]" />
      <h2 className="mt-4 text-lg font-semibold text-[#edf1f7]">
        Code Health
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#8994a7]">
Complexity, dependency, unused file, and syntax findings
will appear here after repository analysis.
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
      <h3 className="text-lg font-semibold">Impact Analysis</h3>
    </div>

    <p className="mt-2 text-xs text-[#8994a7]">
      Discover which files may be affected when you change a file in your repository.
    </p>
  </div>

  {analysisResult ? (
    <ImpactAnalysis
      nodes={analysisResult.dependencyGraph.nodes}
      edges={analysisResult.dependencyGraph.edges}
    />
  ) : (
    <div className="rounded-lg border border-dashed border-[#344052] p-10 text-center">
      <GitBranch size={26} className="mx-auto text-[#687589]" />

      <p className="mt-3 text-sm font-medium">
        Awaiting repository analysis
      </p>

      <p className="mt-2 text-xs text-[#8994a7]">
        Analyze a GitHub repository to explore its file dependencies and potential impact.
      </p>
    </div>
  )}
</section>

          {/* Recent Activity */}
          <section className="rounded-xl border border-[#283241] bg-[#171d28] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Recent Activity</h3>
                <p className="mt-1 text-xs text-[#8994a7]">
                  Latest workspace events
                </p>
              </div>

              <Activity size={19} className="text-[#8994a7]" />
            </div>

            <div className="mt-6 flex flex-col items-center justify-center py-10 text-center">
              <div className="mb-3 rounded-xl bg-[#202938] p-3 text-[#8994a7]">
                <Code2 size={22} />
              </div>

              <p className="text-sm font-medium">No activity yet</p>

              <p className="mt-1 text-xs text-[#8994a7]">
                Your repository analysis history will appear here.
              </p>
            </div>
          </section>

          <footer className="flex flex-col justify-between gap-2 border-t border-[#283241] pt-5 text-xs text-[#687589] sm:flex-row">
            <span>© 2026 RepoLens. Built for developers.</span>

            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#48b99a]" />
              Workspace ready
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}