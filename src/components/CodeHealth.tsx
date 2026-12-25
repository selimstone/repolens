
"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  FileCode2,
  GitBranch,
  Network,
  ShieldCheck,
  Workflow,
  XCircle,
} from "lucide-react";

type CodeHealthData = {
  thresholds: {
    largeFile: number;
    highComplexity: number;
  };
  largeFiles: {
    path: string;
    lines: number;
  }[];
  highComplexityFiles: {
    path: string;
    complexity: number;
  }[];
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

type CodeHealthProps = {
  codeHealth: CodeHealthData;
  unresolvedImports: { file: string; dependency: string }[];
  circularDependencies: string[][];
  onGoToFile: (path: string) => void;
};

type Language =
  | "JavaScript"
  | "TypeScript"
  | "JSX"
  | "TSX"
  | "Python"
  | "Java"
  | "Go"
  | "Unknown";

type Finding = {
  id: string;
  category: string;
  title: string;
  path: string;
  description: string;
  severity: "high" | "medium" | "low";
  language: Language;
  detail?: string;
};

const severityStyles = {
  high: {
    text: "text-rose-400",
    background: "bg-rose-400/10",
    label: "High",
  },
  medium: {
    text: "text-amber-400",
    background: "bg-amber-400/10",
    label: "Medium",
  },
  low: {
    text: "text-sky-400",
    background: "bg-sky-400/10",
    label: "Info",
  },
};

function getLanguage(filePath: string): Language {
  const extension = filePath
    .split(/[\\/]/)
    .pop()
    ?.split(".")
    .pop()
    ?.toLowerCase();

  switch (extension) {
    case "js":
      return "JavaScript";
    case "jsx":
      return "JSX";
    case "ts":
      return "TypeScript";
    case "tsx":
      return "TSX";
    case "py":
      return "Python";
    case "java":
      return "Java";
    case "go":
      return "Go";
    default:
      return "Unknown";
  }
}

export default function CodeHealth({
  codeHealth,
  unresolvedImports,
  circularDependencies,
  onGoToFile,
}: CodeHealthProps) {
  const { t, formatNumber } = useI18n();
  const [selectedFinding, setSelectedFinding] =
    useState<string | null>(null);

  const findings = useMemo<Finding[]>(() => {
    const result: Finding[] = [];

    codeHealth.syntaxErrors.forEach((item, index) => {
      item.errors.forEach((error, errorIndex) => {
        result.push({
          id: `syntax-${index}-${errorIndex}`,
          category: t("Syntax Errors"),
          title: error.message,
          path: item.path,
          description: t("The language parser detected a syntax error in this file."),
          severity: "high",
          language: getLanguage(item.path),
          detail:
            error.line !== null
              ? error.column !== null
                ? t("Line {line}, column {column}", { line: error.line, column: error.column })
                : t("Line {line}", { line: error.line })
              : t("Location information is unavailable."),
        });
      });
    });

    circularDependencies.forEach((cycle, index) => {
      result.push({
        id: `cycle-${index}`,
        category: t("Circular Dependencies"),
        title: t("{count}-file dependency cycle", { count: cycle.length - 1 }),
        path: cycle[0],
        description: t("These files depend on each other directly or indirectly, creating a circular dependency."),
        severity: "high",
        language: getLanguage(cycle[0]),
        detail: cycle.join(" → "),
      });
    });

    unresolvedImports.forEach((item, index) => {
      result.push({
        id: `unresolved-${index}`,
        category: t("Unresolved Imports"),
        title: item.dependency,
        path: item.file,
        description: t("The import path could not be resolved among the analyzed files. This may be caused by a missing file, an incorrect module path, an unsupported extension, or an external dependency."),
        severity: "high",
        language: getLanguage(item.file),
      });
    });

    codeHealth.highComplexityFiles.forEach((file, index) => {
      result.push({
        id: `complexity-${index}`,
        category: t("High Complexity"),
        title: t("Complexity score: {count}", { count: file.complexity }),
        path: file.path,
        description: t("The file has a control flow complexity score of {score}. This value meets or exceeds the configured threshold of {threshold}.", {
          score: file.complexity,
          threshold: codeHealth.thresholds.highComplexity,
        }),
        severity: "medium",
        language: getLanguage(file.path),
      });
    });

    codeHealth.largeFiles.forEach((file, index) => {
      result.push({
        id: `large-${index}`,
        category: t("Large Files"),
        title: t("{count} lines", { count: formatNumber(file.lines) }),
        path: file.path,
        description: t("This file exceeds the configured review threshold of {threshold} lines. Consider splitting it into smaller modules.", {
          threshold: codeHealth.thresholds.largeFile,
        }),
        severity: "medium",
        language: getLanguage(file.path),
      });
    });

    codeHealth.unusedFiles.forEach((path, index) => {
      result.push({
        id: `unused-${index}`,
        category: t("Unused Files"),
        title: t("No static dependency connection found"),
        path,
        description: t("No static dependency path to this file was found from the detected entry points. This does not necessarily mean the file is unused. Check for dynamic imports, framework-managed entry points, and language-specific loading mechanisms before removing it."),
        severity: "low",
        language: getLanguage(path),
      });
    });

    return result;
  }, [
    codeHealth,
    unresolvedImports,
    circularDependencies,
    t,
    formatNumber,
  ]);

  const selected = findings.find(
    (finding) => finding.id === selectedFinding
  );

  const highCount = findings.filter(
    (finding) => finding.severity === "high"
  ).length;

  const mediumCount = findings.filter(
    (finding) => finding.severity === "medium"
  ).length;

  const lowCount = findings.filter(
    (finding) => finding.severity === "low"
  ).length;

  const categories = [
    {
      label: t("Circular Dependencies"),
      count: circularDependencies.length,
      icon: Workflow,
      color: "text-rose-400",
      description: t("Files connected in dependency cycles"),
    },
    {
      label: t("Unused Files"),
      count: codeHealth.unusedFiles.length,
      icon: FileCode2,
      color: "text-sky-400",
      description: t("Files not reachable through static imports"),
    },
    {
      label: t("High Complexity"),
      count: codeHealth.highComplexityFiles.length,
      icon: Network,
      color: "text-amber-400",
      description: t("Files exceeding the complexity threshold"),
    },
    {
      label: t("Large Files"),
      count: codeHealth.largeFiles.length,
      icon: AlertTriangle,
      color: "text-orange-400",
      description: t("Files exceeding the line count threshold"),
    },
    {
      label: t("Unresolved Imports"),
      count: unresolvedImports.length,
      icon: GitBranch,
      color: "text-rose-400",
      description: t("Unresolved local dependencies"),
    },
    {
      label: t("Syntax Errors"),
      count: codeHealth.syntaxErrors.length,
      icon: CircleAlert,
      color: "text-rose-400",
      description: t("Files containing parser errors"),
    },
  ];

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#283241] bg-[#171d28] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#7595f5]" />
            <h2 className="text-lg font-semibold text-[#edf1f7]">
              {t("Code Health")}
            </h2>
          </div>

          <p className="mt-1 text-sm text-[#8994a7]">
            {t("Repository code quality and static analysis findings")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-lg bg-rose-400/10 px-3 py-2 text-rose-400">
            {highCount} {t("high")}
          </span>

          <span className="rounded-lg bg-amber-400/10 px-3 py-2 text-amber-400">
            {mediumCount} {t("medium")}
          </span>

          <span className="rounded-lg bg-sky-400/10 px-3 py-2 text-sky-400">
            {lowCount} {t("info")}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {categories.map((category) => {
          const Icon = category.icon;

          return (
            <div
              key={category.label}
              className="rounded-xl border border-[#283241] bg-[#171d28] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#cbd3df]">
                    {category.label}
                  </p>

                  <p className="mt-1 text-xs text-[#8994a7]">
                    {category.description}
                  </p>
                </div>

                <Icon className={`h-5 w-5 ${category.color}`} />
              </div>

              <p className="mt-4 text-2xl font-semibold text-[#edf1f7]">
                {category.count}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="overflow-hidden rounded-xl border border-[#283241] bg-[#171d28]">
          <div className="flex items-center justify-between border-b border-[#283241] px-4 py-4">
            <div>
              <h3 className="text-sm font-semibold text-[#edf1f7]">
                {t("Analysis Findings")}
              </h3>

              <p className="mt-1 text-xs text-[#8994a7]">
                {t("Select a finding to view its details")}
              </p>
            </div>

            <span className="rounded-lg bg-[#222b39] px-2.5 py-1 text-xs text-[#aeb9ca]">
              {t("{count} findings", { count: formatNumber(findings.length) })}
            </span>
          </div>

          {findings.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-12 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-400" />

              <p className="mt-3 text-sm font-medium text-[#edf1f7]">
                {t("No findings detected")}
              </p>

              <p className="mt-1 max-w-sm text-xs text-[#8994a7]">
                {t("This result covers only the currently available static analysis checks.")}
              </p>
            </div>
          ) : (
            <div className="max-h-[540px] divide-y divide-[#283241] overflow-y-auto">
              {findings.map((finding) => {
                const style = severityStyles[finding.severity];
                const isSelected =
                  selectedFinding === finding.id;

                return (
                  <button
                    key={finding.id}
                    type="button"
                    onClick={() =>
                      setSelectedFinding(
                        isSelected ? null : finding.id
                      )
                    }
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[#202938] ${
                      isSelected ? "bg-[#202938]" : ""
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${style.background}`}
                    >
                      {finding.severity === "high" ? (
                        <XCircle className={`h-4 w-4 ${style.text}`} />
                      ) : finding.severity === "medium" ? (
                        <AlertTriangle className={`h-4 w-4 ${style.text}`} />
                      ) : (
                        <AlertCircle className={`h-4 w-4 ${style.text}`} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#edf1f7]">
                        {finding.category}
                      </p>

                      <p className="mt-0.5 truncate text-xs text-[#8994a7]">
                        {finding.path}
                      </p>
                    </div>

                    <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                      <span
                        className={`rounded-md px-2 py-1 text-[10px] ${style.background} ${style.text}`}
                      >
                        {t(style.label)}
                      </span>

                      <span className="text-[10px] text-[#8994a7]">
                        {finding.language}
                      </span>
                    </div>

                    <ChevronRight
                      className={`h-4 w-4 shrink-0 text-[#8994a7] transition ${
                        isSelected ? "rotate-90" : ""
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#283241] bg-[#171d28] p-5">
          <h3 className="text-sm font-semibold text-[#edf1f7]">
            {t("Finding Details")}
          </h3>

          {selected ? (
            <div className="mt-5 space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded-md px-2.5 py-1 text-xs ${severityStyles[selected.severity].background} ${severityStyles[selected.severity].text}`}
                  >
                    {severityStyles[selected.severity].label}
                  </span>

                  <span className="rounded-md bg-[#222b39] px-2.5 py-1 text-xs text-[#aeb9ca]">
                    {selected.language}
                  </span>
                </div>

                <h4 className="mt-3 break-words text-base font-semibold text-[#edf1f7]">
                  {selected.category}
                </h4>

                <p className="mt-1 break-words text-sm text-[#aeb9ca]">
                  {selected.title}
                </p>
              </div>

              <div className="rounded-lg border border-[#283241] bg-[#10141c] p-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#8994a7]">
                  {t("Related File")}
                </p>

                <p className="mt-2 break-all font-mono text-xs text-[#9bb2ff]">
                  {selected.path}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#aeb9ca]">
                  {t("Description")}
                </p>

                <p className="mt-2 text-sm leading-6 text-[#8994a7]">
                  {selected.description}
                </p>
              </div>

              {selected.detail && (
                <div>
                  <p className="text-xs font-medium text-[#aeb9ca]">
                    {t("Technical Details")}
                  </p>

                  <p className="mt-2 break-words rounded-lg bg-[#10141c] p-3 font-mono text-xs leading-5 text-[#c4cede]">
                    {selected.detail}
                  </p>
                </div>
              )}

<button
  type="button"
  onClick={() => onGoToFile(selected.path)}
  className="inline-flex items-center gap-2 text-sm font-medium text-[#8da8ff] transition hover:text-[#b1c3ff]"
>
  {t("Open {file} in File Explorer", { file: selected.path.split("/").pop() ?? selected.path })}
  <ChevronRight className="h-4 w-4" />
</button>
            </div>
          ) : (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <FileCode2 className="h-9 w-9 text-[#526078]" />

              <p className="mt-3 text-sm font-medium text-[#cbd3df]">
                {t("No finding selected")}
              </p>

              <p className="mt-1 max-w-xs text-xs leading-5 text-[#8994a7]">
                {t("Select a finding from the list to inspect its file path and technical explanation.")}
              </p>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs leading-5 text-[#718096]">
        {t("Note: Unused file detection is based on the static dependency graph. Dynamically loaded or framework-managed files should be reviewed separately. Complexity scores are heuristic measurements calculated at the file level.")}
      </p>
    </section>
  );
}
