
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { BundledLanguage } from "shiki";
import {
  Search,
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  FileCode2,
  FileJson,
  FileText,
  File,
  X,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  Code2,
  Files,
  EyeOff,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

type ExplorerFile = {
  path: string;
  sha: string;
  lines: number;
};

type RepositoryTreeEntry = {
  path: string;
  sha: string;
  size: number;
};

type FileNavigationRequest = {
  path: string;
  requestId: number;
};

type FileExplorerProps = {
  owner?: string;
  repo?: string;
  treeSha?: string;
  files?: ExplorerFile[];
  repositoryTree?: RepositoryTreeEntry[];
  demo?: boolean;
  fileNavigationRequest?: FileNavigationRequest | null;
};

type TreeNode = {
  name: string;
  path: string;
  type: "file" | "folder";
  sha?: string;
  size?: number;
  children?: TreeNode[];
};

type OpenTab = {
  path: string;
  sha: string;
  size: number;
  content: string;
  loading: boolean;
  error: string;
};

type SyntaxToken = {
  content: string;
  color?: string;
  fontStyle?: number;
};

const VIEWABLE_EXTENSIONS = [
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts",
  ".py", ".go", ".java", ".rs", ".c", ".h", ".cpp", ".cc",
  ".hpp", ".cs", ".php", ".rb", ".swift", ".kt", ".kts",
  ".scala", ".lua", ".dart", ".ex", ".exs",
  ".css", ".scss", ".sass", ".less", ".html", ".htm", ".xml", ".svg",
  ".json", ".jsonc", ".json5", ".yml", ".yaml", ".toml",
  ".ini", ".cfg", ".conf", ".properties", ".env.example", ".lock",
  ".md", ".mdx", ".txt", ".text", ".rst", ".adoc", ".asciidoc",
  ".sh", ".bash", ".zsh", ".bat", ".cmd", ".ps1",
  ".sql", ".prisma", ".graphql", ".gql",
  ".csv", ".tsv", ".log", ".patch", ".diff", ".orig", ".bak",
];

const VIEWABLE_FILENAMES = [
  "LICENSE", "LICENSE-APACHE", "LICENSE-MIT", "LICENSE.md",
  "COPYING", "COPYING.LESSER", "NOTICE", "AUTHORS",
  "CONTRIBUTORS", "CHANGELOG", "CONTRIBUTING", "SECURITY",
  "CODE_OF_CONDUCT", "PATENTS", "Makefile", "Dockerfile",
  "Procfile", "Gemfile", "Rakefile", "Justfile",
  "Cargo.lock", "Cargo.toml", "go.mod", "go.sum",
  "requirements", "requirements.txt", ".gitignore",
  ".gitattributes", ".gitmodules", ".editorconfig",
  ".prettierrc", ".npmrc", ".nvmrc", ".vercelignore",
  ".dockerignore", ".env.example", "Gemfile.lock",
];

const DEMO_TREE: RepositoryTreeEntry[] = [
  { path: "README.md", sha: "demo-1", size: 850 },
  { path: "package.json", sha: "demo-2", size: 620 },
  { path: "tsconfig.json", sha: "demo-3", size: 450 },
  { path: "next.config.ts", sha: "demo-4", size: 280 },
  { path: "src/app/page.tsx", sha: "demo-5", size: 1250 },
  { path: "src/components/Navbar.tsx", sha: "demo-6", size: 780 },
  { path: "src/lib/utils.ts", sha: "demo-7", size: 340 },
];

const DEMO_CONTENT: Record<string, string> = {
  "README.md": `# RepoLens Starter

Welcome to the RepoLens demo workspace.

Explore this example project without connecting a GitHub account.

## Features

- Repository exploration
- File preview
- Multiple editor tabs
- Code structure overview

This is a sample project for visitors.`,

  "package.json": `{
  "name": "repolens-starter",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "^16.0.0",
    "react": "^19.0.0",
    "lucide-react": "latest"
  }
}`,

  "tsconfig.json": `{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "strict": true,
    "noEmit": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "jsx": "preserve"
  }
}`,

  "next.config.ts": `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;`,

  "src/app/page.tsx": `import Navbar from "@/components/Navbar";

export default function Home() {
  return (
    <main>
      <Navbar />

      <section>
        <h1>Welcome to RepoLens</h1>
        <p>Explore your codebase.</p>
      </section>
    </main>
  );
}`,

  "src/components/Navbar.tsx": `export default function Navbar() {
  return (
    <nav className="flex items-center justify-between p-4">
      <span className="font-semibold">RepoLens</span>

      <div className="flex gap-4">
        <a href="/">Home</a>
        <a href="/about">About</a>
      </div>
    </nav>
  );
}`,

  "src/lib/utils.ts": `export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}`,
};

function isViewableFile(path: string) {
  const filename = path.split("/").pop()?.toLowerCase() ?? "";

  return (
    VIEWABLE_FILENAMES.some((name) => name.toLowerCase() === filename) ||
    VIEWABLE_EXTENSIONS.some((extension) => filename.endsWith(extension))
  );
}

function getFileIcon(path: string) {
  const filename = path.split("/").pop()?.toLowerCase() ?? "";

  if (filename.endsWith(".json") || filename.endsWith(".jsonc")) {
    return { Icon: FileJson, color: "text-amber-400" };
  }

  if (
    [
      ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs",
      ".py", ".go", ".java", ".rs", ".c", ".cpp",
    ].some((ext) => filename.endsWith(ext))
  ) {
    return { Icon: FileCode2, color: "text-blue-400" };
  }

  if (
    [".md", ".mdx", ".txt", ".text", "license"].some((ext) =>
      filename.endsWith(ext)
    )
  ) {
    return { Icon: FileText, color: "text-emerald-400" };
  }

  if (isViewableFile(path)) {
    return { Icon: FileText, color: "text-[#8ba5ff]" };
  }

  return { Icon: File, color: "text-[#687589]" };
}

let highlighterPromise:
  | ReturnType<typeof import("shiki").createHighlighter>
  | null = null;

async function getHighlighter() {
  if (!highlighterPromise) {
    const { createHighlighter } = await import("shiki");

    highlighterPromise = createHighlighter({
      themes: ["github-dark"],
      langs: [
        "javascript", "typescript", "python", "go", "java", "rust",
        "json", "jsonc", "markdown", "css", "scss", "html", "xml",
        "yaml", "toml", "ini", "bash", "sql", "graphql", "prisma",
        "docker", "make", "text",
      ],
    });
  }

  return highlighterPromise;
}

function getLanguage(path: string): BundledLanguage {
  const filename = path.split("/").pop()?.toLowerCase() ?? "";
  const extension = filename.split(".").pop() ?? "";

  if (filename === "dockerfile") return "docker";
  if (filename === "makefile") return "make";

  const languages: Record<string, BundledLanguage> = {
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    ts: "typescript",
    tsx: "typescript",
    py: "python",
    go: "go",
    java: "java",
    rs: "rust",
    json: "json",
    jsonc: "jsonc",
    md: "markdown",
    mdx: "markdown",
    css: "css",
    scss: "scss",
    html: "html",
    htm: "html",
    xml: "xml",
    svg: "xml",
    yml: "yaml",
    yaml: "yaml",
    toml: "toml",
    ini: "ini",
    sh: "bash",
    bash: "bash",
    sql: "sql",
    graphql: "graphql",
    gql: "graphql",
    prisma: "prisma",
  };

  return languages[extension] ?? "text";
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FileExplorer({
  owner = "",
  repo = "",
  treeSha = "",
  files = [],
  repositoryTree = [],
  demo = false,
  fileNavigationRequest = null,
}: FileExplorerProps) {
  const { t, formatNumber } = useI18n();
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [tabs, setTabs] = useState<OpenTab[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [activePath, setActivePath] = useState("");
  const [highlightedLines, setHighlightedLines] = useState<
    SyntaxToken[][] | null
  >(null);

  const treeEntries = demo ? DEMO_TREE : repositoryTree;
  const projectName = demo ? "repolens-starter" : repo;

  const fileTree = useMemo(() => {
    const root: TreeNode = {
      name: projectName,
      path: "",
      type: "folder",
      children: [],
    };

    for (const file of treeEntries) {
      const parts = file.path.split("/");
      let current = root;

      parts.forEach((part, index) => {
        const isFile = index === parts.length - 1;
        const path = parts.slice(0, index + 1).join("/");

        let existing = current.children?.find(
          (node) => node.name === part
        );

        if (!existing) {
          existing = {
            name: part,
            path,
            type: isFile ? "file" : "folder",
            ...(isFile
              ? { sha: file.sha, size: file.size }
              : { children: [] }),
          };

          current.children?.push(existing);
        }

        if (!isFile) current = existing;
      });
    }

    const sortTree = (nodes: TreeNode[]) => {
      nodes.sort((a, b) => {
        if (a.type !== b.type) {
          return a.type === "folder" ? -1 : 1;
        }

        return a.name.localeCompare(b.name);
      });

      nodes.forEach((node) => {
        if (node.children) sortTree(node.children);
      });
    };

    sortTree(root.children ?? []);
    return root;
  }, [treeEntries, projectName]);

  const visibleTree = useMemo(() => {
    if (!search.trim()) return fileTree.children ?? [];

    const query = search.toLowerCase();

    const filterNodes = (nodes: TreeNode[]): TreeNode[] => {
      return nodes.reduce<TreeNode[]>((result, node) => {
        if (node.type === "file") {
          if (node.path.toLowerCase().includes(query)) result.push(node);
          return result;
        }

        const children = filterNodes(node.children ?? []);

        if (
          children.length > 0 ||
          node.name.toLowerCase().includes(query)
        ) {
          result.push({ ...node, children });
        }

        return result;
      }, []);
    };

    return filterNodes(fileTree.children ?? []);
  }, [fileTree, search]);

  const activeTab = tabs.find((tab) => tab.path === activePath);

  useEffect(() => {
    let cancelled = false;

    async function highlightCode() {
      if (!activeTab || activeTab.loading || activeTab.error) {
        setHighlightedLines(null);
        return;
      }

      try {
        const highlighter = await getHighlighter();

        const result = highlighter.codeToTokens(activeTab.content, {
          lang: getLanguage(activeTab.path),
          theme: "github-dark",
        });

        if (!cancelled) setHighlightedLines(result.tokens);
      } catch (error) {
        console.error("Syntax highlighting error:", error);
        if (!cancelled) setHighlightedLines(null);
      }
    }

    void highlightCode();

    return () => {
      cancelled = true;
    };
  }, [
    activeTab?.path,
    activeTab?.content,
    activeTab?.loading,
    activeTab?.error,
    activeTab,
  ]);

  const openFile = useCallback(async (file: RepositoryTreeEntry) => {
    if (!isViewableFile(file.path)) return;

    const existing = tabs.find((tab) => tab.path === file.path);

    if (existing) {
      setActivePath(file.path);
      return;
    }

    const newTab: OpenTab = {
      path: file.path,
      sha: file.sha,
      size: file.size,
      content: "",
      loading: true,
      error: "",
    };

    setTabs((current) => [...current, newTab]);
    setActivePath(file.path);

    if (demo) {
      setTabs((current) =>
        current.map((tab) =>
          tab.path === file.path
            ? {
                ...tab,
                content: DEMO_CONTENT[file.path] ?? "// Example file",
                loading: false,
                error: "",
              }
            : tab
        )
      );
      return;
    }

    try {
      const params = new URLSearchParams({
        owner,
        repo,
        sha: file.sha,
        path: file.path,
        treeSha,
      });

      const response = await fetch(
        `/api/github/file?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(t(data.error || "Could not load file."));
      }

      setTabs((current) =>
        current.map((tab) =>
          tab.path === file.path
            ? {
                ...tab,
                content: data.content ?? "",
                loading: false,
                error: "",
              }
            : tab
        )
      );
    } catch (error) {
      setTabs((current) =>
        current.map((tab) =>
          tab.path === file.path
            ? {
                ...tab,
                loading: false,
                error:
                  error instanceof Error
                    ? error.message
                    : t("An unexpected error occurred."),
              }
            : tab
        )
      );
    }
  }, [tabs, demo, owner, repo, treeSha, t]);

  useEffect(() => {
    if (!fileNavigationRequest) return;

    const targetFile = treeEntries.find(
      (file) => file.path === fileNavigationRequest.path
    );

    if (!targetFile || !isViewableFile(targetFile.path)) {
      console.warn(
        "File Explorer: Requested file was not found:",
        fileNavigationRequest.path
      );
      return;
    }

    const folders = targetFile.path
      .split("/")
      .slice(0, -1)
      .map((_, index, parts) =>
        parts.slice(0, index + 1).join("/")
      );

    setExpanded((current) => {
      const next = new Set(current);
      folders.forEach((folder) => next.add(folder));
      return next.size === current.length ? current : Array.from(next);
    });

    void openFile(targetFile);
  }, [fileNavigationRequest, treeEntries, openFile]);

  function closeTab(path: string) {
    const index = tabs.findIndex((tab) => tab.path === path);
    const remaining = tabs.filter((tab) => tab.path !== path);

    setTabs(remaining);

    if (activePath === path) {
      const nextTab = remaining[Math.max(0, index - 1)];
      setActivePath(nextTab?.path ?? "");
    }
  }

  function toggleFolder(path: string) {
    setExpanded((current) =>
      current.includes(path)
        ? current.filter((item) => item !== path)
        : [...current, path]
    );
  }

  async function copyContent() {
    if (!activeTab) return;

    try {
      await navigator.clipboard.writeText(activeTab.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access may be unavailable.
    }
  }

  function renderTree(nodes: TreeNode[], depth = 0) {
    return nodes.map((node) => {
      const isExpanded =
        search.trim() !== "" || expanded.includes(node.path);

      if (node.type === "folder") {
        const FolderIcon = isExpanded ? FolderOpen : Folder;
        const containsActive =
          activePath !== "" && activePath.startsWith(`${node.path}/`);

        return (
          <div key={node.path} className="file-tree-branch">
            <button
              type="button"
              aria-expanded={isExpanded}
              data-tree-path={node.path}
              onClick={() => toggleFolder(node.path)}
              className={`file-tree-row file-tree-folder ${
                isExpanded ? "is-expanded" : ""
              } ${containsActive ? "contains-active" : ""}`}
              style={{ paddingLeft: `${10 + depth * 13}px` }}
            >
              <span className="file-tree-chevron" aria-hidden="true">
                {isExpanded ? (
                  <ChevronDown size={13} />
                ) : (
                  <ChevronRight size={13} />
                )}
              </span>

              <FolderIcon
                size={15}
                className="file-tree-folder-icon shrink-0"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate">{node.name}</span>
            </button>

            {isExpanded && node.children && (
              <div className="file-tree-children">
                {renderTree(node.children, depth + 1)}
              </div>
            )}
          </div>
        );
      }

      const active = activePath === node.path;
      const viewable = isViewableFile(node.path);
      const { Icon, color } = getFileIcon(node.path);

      return (
        <button
          key={node.path}
          type="button"
          data-tree-path={node.path}
          aria-current={active ? "page" : undefined}
          onClick={() => {
            if (viewable && node.sha) {
              void openFile({
                path: node.path,
                sha: node.sha,
                size: node.size ?? 0,
              });
            }
          }}
          disabled={!viewable}
          title={
            viewable
              ? node.path
              : "This file type cannot be previewed."
          }
          className={`file-tree-row file-tree-file ${
            active ? "is-active" : ""
          } ${viewable ? "" : "is-unavailable"}`}
          style={{ paddingLeft: `${29 + depth * 13}px` }}
        >
          <Icon
            size={14}
            className={`shrink-0 ${active ? "text-[#b8d3fb]" : color}`}
            aria-hidden="true"
          />

          <span className="min-w-0 flex-1 truncate">{node.name}</span>

          {!viewable && (
            <EyeOff size={11} className="ml-auto shrink-0 opacity-50" aria-hidden="true" />
          )}
        </button>
      );
    });
  }

  const totalFiles = treeEntries.length;
  const analyzedCount = files.length;

  const folderCount = useMemo(() => {
    const folders = new Set<string>();

    treeEntries.forEach((file) => {
      const parts = file.path.split("/");

      for (let i = 1; i < parts.length; i++) {
        folders.add(parts.slice(0, i).join("/"));
      }
    });

    return folders.size;
  }, [treeEntries]);

  return (
    <div className="file-explorer-shell w-full overflow-hidden rounded-xl border shadow-[0_16px_44px_rgba(2,7,13,0.28)]">
      {/* Header */}
      <div className="file-explorer-header flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#344052] bg-[#202938] text-[#8ba5ff]">
            <Files size={18} />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#edf1f7]">
              {t("Repository Explorer")}
            </h3>
            <p className="mt-0.5 truncate text-[11px] text-[#8994a7]">
              {demo ? t("Guest Preview · Example Project") : `${owner}/${repo}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="file-explorer-stat rounded-lg border px-3 py-2">
            <p className="text-[10px] text-[#687589]">{t("Files")}</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#edf1f7]">
              {totalFiles}
            </p>
          </div>

          <div className="file-explorer-stat rounded-lg border px-3 py-2">
            <p className="text-[10px] text-[#687589]">{t("Analyzed")}</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#8ba5ff]">
              {analyzedCount}
            </p>
          </div>

          <div className="file-explorer-stat rounded-lg border px-3 py-2">
            <p className="text-[10px] text-[#687589]">{t("Folders")}</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#edf1f7]">
              {folderCount}
            </p>
          </div>
        </div>
      </div>

      {/* Explorer body */}
      <div className="flex h-[min(760px,75vh)] min-h-[420px] w-full min-w-0 sm:min-h-[560px]">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside className="file-explorer-sidebar flex h-full w-[220px] shrink-0 flex-col overflow-hidden border-r sm:w-[280px]">
            <div className="file-explorer-sidebar-header flex h-11 shrink-0 items-center justify-between border-b px-3">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8994a7]">
                {t("Explorer")}
              </span>

              <button
                onClick={() => setSidebarOpen(false)}
                title={t("Hide sidebar")}
                className="rounded p-1.5 text-[#687589] transition hover:bg-[#202938] hover:text-white"
              >
                <PanelLeftClose size={14} />
              </button>
            </div>

            <div className="file-explorer-search-wrap shrink-0 border-b p-3">
              <div className="flex h-9 items-center gap-2 rounded-lg border border-[#283241] bg-[#10141c] px-3 transition focus-within:border-[#7595f5]/60">
                <Search size={14} className="shrink-0 text-[#687589]" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("Find a file...")}
                  className="w-full min-w-0 bg-transparent text-xs text-white outline-none placeholder:text-[#687589]"
                />

                {search && (
                  <button
                    onClick={() => setSearch("")}
                    className="text-[#687589] hover:text-white"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="file-explorer-tree-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3" role="tree" aria-label="Repository file tree">
              <div className="mb-2 flex items-center justify-between px-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#687589]">
                  {projectName}
                </span>

                <span className="text-[10px] tabular-nums text-[#526078]">
                  {totalFiles}
                </span>
              </div>

              {visibleTree.length > 0 ? (
                renderTree(visibleTree)
              ) : (
                <p className="px-3 py-8 text-center text-xs text-[#687589]">
                  {t("No files found.")}
                </p>
              )}
            </div>

            <div className="shrink-0 border-t border-[#283241] px-3 py-3">
              <div className="flex items-center gap-2 text-[10px] text-[#687589]">
                <span className="size-1.5 rounded-full bg-[#48b99a]" />
                {demo ? t("Demo preview") : t("Repository loaded")}
              </div>
            </div>
          </aside>
        )}

        {/* Main editor */}
        <section className="file-explorer-editor flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* Editor toolbar */}
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#283241] bg-[#131923] px-3">
            <div className="flex min-w-0 items-center gap-2">
              {!sidebarOpen && (
                <button
                  onClick={() => setSidebarOpen(true)}
                  title={t("Show sidebar")}
                  className="rounded p-1.5 text-[#8994a7] transition hover:bg-[#202938] hover:text-white"
                >
                  <PanelLeftOpen size={15} />
                </button>
              )}

              <Code2 size={14} className="shrink-0 text-[#8ba5ff]" />

              <span className="truncate text-[11px] text-[#8994a7]">
                {activeTab
                  ? activeTab.path
                  : t("Select a file to start exploring")}
              </span>
            </div>

            {activeTab && (
              <button
                onClick={copyContent}
                disabled={activeTab.loading || !!activeTab.error}
                className="ml-3 flex shrink-0 items-center gap-1.5 rounded-md border border-[#344052] px-2.5 py-1.5 text-[10px] text-[#aeb9ca] transition hover:border-[#7595f5]/50 hover:bg-[#202938] disabled:opacity-40"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? t("Copied") : t("Copy")}
              </button>
            )}
          </div>

          {/* Tabs */}
          {tabs.length > 0 && (
            <div className="flex h-10 shrink-0 overflow-x-auto overflow-y-hidden border-b border-[#283241] bg-[#131923]">
              {tabs.map((tab) => {
                const { Icon, color } = getFileIcon(tab.path);
                const active = activePath === tab.path;

                return (
                  <div
                    key={tab.path}
                    className={`file-explorer-tab group flex max-w-[210px] shrink-0 items-center gap-2 border-r border-[#283241] px-3 ${
                      active
                        ? "border-t-2 border-t-[#7595f5] bg-[#10141c]"
                        : "border-t-2 border-t-transparent bg-[#131923] hover:bg-[#171d28]"
                    }`}
                  >
                    <button
                      onClick={() => setActivePath(tab.path)}
                      className="flex min-w-0 items-center gap-2"
                    >
                      <Icon size={13} className={`shrink-0 ${color}`} />
                      <span
                        className={`truncate text-[11px] ${
                          active ? "text-[#edf1f7]" : "text-[#8994a7]"
                        }`}
                      >
                        {tab.path.split("/").pop()}
                      </span>
                    </button>

                    <button
                      onClick={() => closeTab(tab.path)}
                      title={t("Close tab")}
                      className="shrink-0 rounded p-0.5 text-[#687589] opacity-0 transition hover:bg-[#283241] hover:text-white group-hover:opacity-100"
                    >
                      <X size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Editor content: this area owns scrolling */}
          <div className="relative min-h-0 flex-1 overflow-hidden">
            {!activeTab ? (
              <div className="flex h-full min-h-0 flex-col items-center justify-center overflow-auto px-6 text-center">
                <div className="mb-5 flex size-16 shrink-0 items-center justify-center rounded-2xl border border-[#344052] bg-[#171d28] text-[#7595f5]">
                  <Files size={28} strokeWidth={1.5} />
                </div>

                <h4 className="text-sm font-semibold text-[#edf1f7]">
                  {t("Explore your codebase")}
                </h4>

                <p className="mt-2 max-w-[300px] text-xs leading-6 text-[#8994a7]">
                  {t("Select a file from the repository tree to inspect its contents. You can open multiple files and switch between tabs.")}
                </p>

                <div className="mt-6 flex items-center gap-4 text-[10px] text-[#687589]">
                  <span className="flex items-center gap-1.5">
                    <Folder size={12} className="text-[#8ba5ff]" />
                    {t("{count} folders", { count: formatNumber(folderCount) })}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <FileCode2 size={12} className="text-blue-400" />
                    {t("{count} files", { count: formatNumber(totalFiles) })}
                  </span>
                </div>
              </div>
            ) : activeTab.loading ? (
              <div className="flex h-full min-h-0 items-center justify-center gap-3 text-xs text-[#8994a7]">
                <Loader2 size={17} className="animate-spin text-[#8ba5ff]" />
                {t("Loading {file}", { file: activeTab.path.split("/").pop() ?? activeTab.path })}
              </div>
            ) : activeTab.error ? (
              <div className="flex h-full min-h-0 flex-col items-center justify-center gap-3 overflow-auto px-6 text-center">
                <AlertCircle size={25} className="text-[#e17887]" />
                <p className="text-xs text-[#e17887]">
                  {t(activeTab.error)}
                </p>
                <button
                  onClick={() => closeTab(activeTab.path)}
                  className="rounded-md border border-[#344052] px-3 py-1.5 text-[11px] text-[#aeb9ca] hover:bg-[#202938]"
                >
                  {t("Close tab")}
                </button>
              </div>
            ) : (
              <div className="h-full min-h-0 w-full overflow-auto overscroll-contain">
                <div className="sticky top-0 z-10 flex min-w-max items-center justify-between gap-8 border-b border-[#283241] bg-[#10141c]/95 px-4 py-2 backdrop-blur">
                  <span className="truncate text-[10px] text-[#687589]">
                    {activeTab.path}
                  </span>

                  <span className="shrink-0 text-[10px] tabular-nums text-[#687589]">
                    {t("{count} lines", { count: formatNumber(activeTab.content.split("\n").length) })} ·{" "}
                    {formatSize(activeTab.size)}
                  </span>
                </div>

                <pre className="min-w-max py-4 font-mono text-[12px] leading-[23px]">
                  {activeTab.content.split("\n").map((line, index) => {
                    const tokens = highlightedLines?.[index];

                    return (
                      <div
                        key={index}
                        className="flex min-h-[23px] w-max min-w-full hover:bg-[#171d28]"
                      >
                        <span className="sticky left-0 z-[1] flex w-14 shrink-0 select-none items-start justify-end border-r border-[#283241] bg-[#10141c] pr-4 text-[10px] leading-[23px] text-[#526078]">
                          {index + 1}
                        </span>

                        <code className="whitespace-pre px-4 text-[#c7d1df]">
                          {tokens ? (
                            tokens.map((token, tokenIndex) => (
                              <span
                                key={tokenIndex}
                                style={{
                                  color: token.color,
                                  fontStyle:
                                    token.fontStyle && (token.fontStyle & 1)
                                      ? "italic"
                                      : undefined,
                                  fontWeight:
                                    token.fontStyle && (token.fontStyle & 2)
                                      ? "bold"
                                      : undefined,
                                  textDecoration:
                                    token.fontStyle && (token.fontStyle & 4)
                                      ? "underline"
                                      : undefined,
                                }}
                              >
                                {token.content}
                              </span>
                            ))
                          ) : (
                            line || " "
                          )}
                        </code>
                      </div>
                    );
                  })}
                </pre>
              </div>
            )}
          </div>

          {/* Fixed editor status bar */}
          <div className="flex h-8 shrink-0 items-center justify-between gap-3 border-t border-[#283241] bg-[#131923] px-3">
            <div className="flex min-w-0 items-center gap-3 overflow-hidden text-[10px] text-[#687589]">
              <span className="flex shrink-0 items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-[#48b99a]" />
                RepoLens
              </span>

              {activeTab && (
                <>
                  <span className="shrink-0">
                    {activeTab.path.split(".").pop()?.toUpperCase()}
                  </span>
                  <span className="shrink-0">
                    {activeTab.content.split("\n").length} lines
                  </span>
                </>
              )}
            </div>

            <span className="shrink-0 text-[10px] text-[#526078]">
              {tabs.length} open {tabs.length === 1 ? "tab" : "tabs"}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
