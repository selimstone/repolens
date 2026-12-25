
"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import {
  AlertTriangle,
  ArrowDownRight,
  CheckCircle2,
  ChevronDown,
  FileCode2,
  GitBranch,
  Search,
  ShieldAlert,
  Zap,
  Layers3,
  Network,
  RotateCcw,
  Activity,
} from "lucide-react";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  BackgroundVariant,
  type Edge,
  type Node,
} from "@xyflow/react";

type GraphNode = {
  id: string;
  label: string;
  path: string;
  lines: number;
};

type GraphEdge = {
  id: string;
  source: string;
  target: string;
  specifier: string;
};

type ImpactAnalysisProps = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

type ImpactedFile = {
  path: string;
  depth: number;
  chain: string[];
};

type ImpactNodeData = {
  label: React.ReactNode;
};

function getFileExtension(path: string) {
  return path.split(".").pop()?.toUpperCase() ?? "FILE";
}

function getFileName(path: string) {
  return path.split("/").pop() ?? path;
}

function getDepthLabel(depth: number) {
  if (depth === 0) return "SELECTED";
  if (depth === 1) return "DIRECT IMPACT";
  return "INDIRECT IMPACT";
}

function getNodeColor(depth: number) {
  if (depth === 0) {
    return {
      border: "#7595f5",
      background: "#1b2b4b",
      glow: "rgba(117,149,245,0.25)",
      text: "#a9bcff",
    };
  }

  if (depth === 1) {
    return {
      border: "#55c2d8",
      background: "#172d36",
      glow: "rgba(85,194,216,0.16)",
      text: "#75d7e8",
    };
  }

  return {
    border: "#e7a64b",
    background: "#30291e",
    glow: "rgba(231,166,75,0.12)",
    text: "#f0bd70",
  };
}

export default function ImpactAnalysis({
  nodes,
  edges,
}: ImpactAnalysisProps) {
  const { t, formatNumber } = useI18n();
  const [selectedPath, setSelectedPath] = useState(nodes[0]?.path ?? "");
  const [search, setSearch] = useState("");

  const selectedNode =
    nodes.find(
      (node) =>
        node.path === selectedPath || node.id === selectedPath
    ) ?? nodes[0];

  const impactedFiles = useMemo(() => {
    if (!selectedNode) return [];

    const visited = new Set<string>([selectedNode.id]);

    const queue: {
      id: string;
      chain: string[];
    }[] = [
      {
        id: selectedNode.id,
        chain: [selectedNode.id],
      },
    ];

    const results: ImpactedFile[] = [];

    // Original direction:
    // source imports target.
    //
    // Impact direction:
    // target affects source.

    while (queue.length > 0) {
      const current = queue.shift();

      if (!current) continue;

      const dependents = edges.filter(
        (edge) => edge.target === current.id
      );

      for (const edge of dependents) {
        if (visited.has(edge.source)) continue;

        visited.add(edge.source);

        const nextChain = [
          ...current.chain,
          edge.source,
        ];

        const affectedNode = nodes.find(
          (node) => node.id === edge.source
        );

        if (affectedNode) {
          results.push({
            path: affectedNode.path,
            depth: nextChain.length - 1,
            chain: nextChain,
          });
        }

        queue.push({
          id: edge.source,
          chain: nextChain,
        });
      }
    }

    return results.sort(
      (a, b) =>
        a.depth - b.depth ||
        a.path.localeCompare(b.path)
    );
  }, [selectedNode, nodes, edges]);

  const directImpacts = useMemo(
    () => impactedFiles.filter((file) => file.depth === 1),
    [impactedFiles]
  );

  const indirectImpacts = useMemo(
    () => impactedFiles.filter((file) => file.depth > 1),
    [impactedFiles]
  );

  const maximumDependencyDepth = useMemo(
    () =>
      impactedFiles.reduce(
        (maximum, file) =>
          Math.max(maximum, file.depth),
        0
      ),
    [impactedFiles]
  );

  const filteredFiles = useMemo(
    () =>
      impactedFiles.filter((file) =>
        file.path.toLowerCase().includes(search.toLowerCase())
      ),
    [impactedFiles, search]
  );

  const impactGraph = useMemo(() => {
    if (!selectedNode) {
      return {
        nodes: [] as Node<ImpactNodeData>[],
        edges: [] as Edge[],
      };
    }

    const depthById = new Map<string, number>();

    depthById.set(selectedNode.id, 0);

    for (const file of impactedFiles) {
      const original = nodes.find(
        (node) => node.path === file.path
      );

      if (!original) continue;

      const currentDepth = depthById.get(original.id);

      if (
        currentDepth === undefined ||
        file.depth < currentDepth
      ) {
        depthById.set(original.id, file.depth);
      }
    }

    const groups = new Map<number, GraphNode[]>();

    for (const [id, depth] of depthById.entries()) {
      const original = nodes.find(
        (node) => node.id === id
      );

      if (!original) continue;

      const group = groups.get(depth) ?? [];

      group.push(original);
      groups.set(depth, group);
    }

    const graphNodes: Node<ImpactNodeData>[] = [];

    const depthValues = [...groups.keys()].sort(
      (a, b) => a - b
    );

    for (const depth of depthValues) {
      const group = groups.get(depth) ?? [];

      const sorted = [...group].sort((a, b) =>
        a.path.localeCompare(b.path)
      );

      sorted.forEach((original, index) => {
        const colors = getNodeColor(depth);

        const isSelected = depth === 0;

        graphNodes.push({
          id: original.id,
          type: "default",
          position: {
            x: depth * 340,
            y:
              (index - (sorted.length - 1) / 2) *
              145,
          },
          data: {
            label: (
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileCode2
                      size={14}
                      className="shrink-0"
                      style={{ color: colors.text }}
                    />

                    <span
                      className="truncate text-[10px] font-bold tracking-wide"
                      style={{ color: colors.text }}
                    >
                      {getFileExtension(original.path)}
                    </span>
                  </div>

                  <span
                    className="rounded px-1.5 py-0.5 text-[8px] font-bold tracking-wider"
                    style={{
                      color: colors.text,
                      background: `${colors.border}18`,
                    }}
                  >
                    {getDepthLabel(depth)}
                  </span>
                </div>

                <div
                  className="break-all text-[11px] font-semibold leading-relaxed"
                  style={{
                    color: isSelected ? "#ffffff" : "#e1e8f2",
                  }}
                >
                  {getFileName(original.path)}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                  <span className="truncate text-[9px] text-[#8994a7]">
                    {original.path}
                  </span>

                  <span className="shrink-0 text-[9px] text-[#687589]">
                    {original.lines} lines
                  </span>
                </div>
              </div>
            ),
          },
          style: {
            width: 250,
            padding: "13px",
            borderRadius: "12px",
            background: colors.background,
            border: `1px solid ${colors.border}`,
            color: "#edf1f7",
            boxShadow: `0 0 28px ${colors.glow}`,
            transition:
              "background 250ms ease, border-color 250ms ease, box-shadow 250ms ease",
          },
        });
      });
    }

    const graphEdges: Edge[] = [];
    const edgeIds = new Set<string>();

    for (const edge of edges) {
      // Reverse original dependency direction.
      const source = edge.target;
      const target = edge.source;

      const sourceDepth = depthById.get(source);
      const targetDepth = depthById.get(target);

      if (
        sourceDepth === undefined ||
        targetDepth === undefined
      ) {
        continue;
      }

      // Keep the graph flowing from the selected file
      // toward its affected dependents.
      if (targetDepth !== sourceDepth + 1) {
        continue;
      }

      const edgeId = `${source}->${target}`;

      if (edgeIds.has(edgeId)) continue;

      edgeIds.add(edgeId);

      const direct = sourceDepth === 0;

      graphEdges.push({
        id: edgeId,
        source,
        target,
        type: "smoothstep",
        animated: true,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: direct ? "#55c2d8" : "#e7a64b",
          width: 18,
          height: 18,
        },
        style: {
          stroke: direct ? "#55c2d8" : "#e7a64b",
          strokeWidth: direct ? 2.2 : 1.8,
          strokeDasharray: "7 5",
          opacity: 0.9,
        },
      });
    }

    return {
      nodes: graphNodes,
      edges: graphEdges,
    };
  }, [selectedNode, impactedFiles, nodes, edges]);

  const impactLevel =
    impactedFiles.length === 0
      ? "None"
      : impactedFiles.length >= 10
        ? "High"
        : impactedFiles.length >= 4
          ? "Medium"
          : "Low";

  const impactColor =
    impactLevel === "High"
      ? "text-[#e17887] bg-[#e17887]/10 border-[#e17887]/20"
      : impactLevel === "Medium"
        ? "text-[#e7a64b] bg-[#e7a64b]/10 border-[#e7a64b]/20"
        : impactLevel === "Low"
          ? "text-[#48b99a] bg-[#48b99a]/10 border-[#48b99a]/20"
          : "text-[#8994a7] bg-[#8994a7]/10 border-[#344052]";

  if (nodes.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#344052] p-10 text-center">
        <GitBranch
          size={28}
          className="mx-auto text-[#687589]"
        />

        <p className="mt-4 text-sm font-medium text-white">
          {t("No dependency data available")}
        </p>

        <p className="mt-2 text-xs text-[#8994a7]">
          {t("Run repository analysis to calculate file impact.")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Selection */}
      <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <label className="mb-2 block text-xs font-medium text-[#8994a7]">
            {t("Select a file to analyze")}
          </label>

          <div className="relative">
            <FileCode2
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#687589]"
            />

            <select
              value={selectedNode?.path ?? ""}
              onChange={(event) =>
                setSelectedPath(event.target.value)
              }
              className="w-full appearance-none rounded-lg border border-[#344052] bg-[#10141c] py-3 pl-10 pr-10 text-sm text-white outline-none transition focus:border-[#7595f5]"
            >
              {nodes
                .slice()
                .sort((a, b) =>
                  a.path.localeCompare(b.path)
                )
                .map((node) => (
                  <option key={node.id} value={node.path}>
                    {node.path}
                  </option>
                ))}
            </select>

            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8994a7]"
            />
          </div>
        </div>

        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-xs font-semibold ${impactColor}`}
        >
          {impactLevel === "High" ? (
            <ShieldAlert size={16} />
          ) : impactLevel === "None" ? (
            <CheckCircle2 size={16} />
          ) : (
            <Zap size={16} />
          )}

          {impactLevel === "None"
            ? t("No impact detected")
            : t("{level} impact", { level: t(impactLevel) })}
        </div>
      </div>

      {selectedNode && (
        <>
          {/* Selected file */}
          <div className="relative overflow-hidden rounded-xl border border-[#7595f5]/25 bg-gradient-to-br from-[#1b2b4b]/60 to-[#10141c] p-5">
            <div className="absolute -right-12 -top-12 size-40 rounded-full bg-[#7595f5]/5 blur-3xl" />

            <div className="relative flex items-start gap-3">
              <div className="rounded-lg border border-[#7595f5]/20 bg-[#7595f5]/10 p-2.5 text-[#8ba5ff]">
                <FileCode2 size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-[#7595f5]/25 bg-[#7595f5]/10 px-2 py-1 text-[9px] font-bold tracking-wider text-[#a9bcff]">
                    {t("SELECTED FILE")}
                  </span>

                  <span className="text-[10px] text-[#687589]">
                    {getFileExtension(selectedNode.path)}
                  </span>
                </div>

                <p className="mt-2 break-all text-sm font-semibold text-white">
                  {selectedNode.path}
                </p>

                <p className="mt-1 text-xs text-[#8994a7]">
                  {formatNumber(selectedNode.lines)} {t("lines of code · Impact origin")}
                </p>
              </div>

              <Activity
                size={20}
                className="hidden shrink-0 text-[#7595f5] sm:block"
              />
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <div className="rounded-xl border border-[#283241] bg-[#10141c] p-4">
              <div className="flex items-center gap-2 text-[#8994a7]">
                <Network size={14} />
                <p className="text-xs">{t("Total Affected")}</p>
              </div>

              <p className="mt-3 text-2xl font-bold tabular-nums text-white">
                {impactedFiles.length}
              </p>

              <p className="mt-1 text-[10px] text-[#687589]">
                {t("Dependent files")}
              </p>
            </div>

            <div className="rounded-xl border border-[#55c2d8]/20 bg-[#172b35]/40 p-4">
              <div className="flex items-center gap-2 text-[#75d7e8]">
                <Zap size={14} />
                <p className="text-xs">{t("Direct Impact")}</p>
              </div>

              <p className="mt-3 text-2xl font-bold tabular-nums text-[#75d7e8]">
                {directImpacts.length}
              </p>

              <p className="mt-1 text-[10px] text-[#687589]">
                {t("First-level dependents")}
              </p>
            </div>

            <div className="rounded-xl border border-[#e7a64b]/20 bg-[#30291e]/30 p-4">
              <div className="flex items-center gap-2 text-[#e7a64b]">
                <Layers3 size={14} />
                <p className="text-xs">{t("Indirect Impact")}</p>
              </div>

              <p className="mt-3 text-2xl font-bold tabular-nums text-[#e7a64b]">
                {indirectImpacts.length}
              </p>

              <p className="mt-1 text-[10px] text-[#687589]">
                {t("Further dependents")}
              </p>
            </div>

            <div className="rounded-xl border border-[#283241] bg-[#10141c] p-4">
              <div className="flex items-center gap-2 text-[#8994a7]">
                <GitBranch size={14} />
                <p className="text-xs">{t("Maximum Depth")}</p>
              </div>

              <p className="mt-3 text-2xl font-bold tabular-nums text-white">
                {maximumDependencyDepth}
              </p>

              <p className="mt-1 text-[10px] text-[#687589]">
                {t("Dependency steps")}
              </p>
            </div>
          </div>

          {/* Explanation */}
          <div className="flex items-start gap-3 rounded-lg border border-[#7595f5]/20 bg-[#7595f5]/5 p-4">
            <AlertTriangle
              size={17}
              className="mt-0.5 shrink-0 text-[#8ba5ff]"
            />

            <p className="text-xs leading-5 text-[#aab6ca]">
              {t("Changing this file may affect {count} other {files}.", {
                count: formatNumber(impactedFiles.length),
                files: impactedFiles.length === 1 ? t("file") : t("files"),
              })}{" "}
              <span className="font-semibold text-white">
                {impactedFiles.length} other{" "}
                {impactedFiles.length === 1 ? "file" : "files"}.
              </span>{" "}
              Results are based on detected repository import
              relationships, not a runtime execution test.
            </p>
          </div>

          {/* Visual Impact Map */}
          <div>
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-lg border border-[#7595f5]/20 bg-[#7595f5]/10 text-[#8ba5ff]">
                    <Network size={16} />
                  </div>

                  <h4 className="text-sm font-semibold text-white">
                    {t("Visual Impact Map")}
                  </h4>
                </div>

                <p className="mt-2 text-xs text-[#8994a7]">
                  {t("Explore how changes propagate through your codebase.")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-md border border-[#7595f5]/20 bg-[#7595f5]/5 px-2.5 py-1.5 text-[10px] text-[#a9bcff]">
                  <span className="size-2 rounded-full bg-[#7595f5]" />
                  {t("Selected")}
                </span>

                <span className="flex items-center gap-1.5 rounded-md border border-[#55c2d8]/20 bg-[#55c2d8]/5 px-2.5 py-1.5 text-[10px] text-[#75d7e8]">
                  <span className="size-2 rounded-full bg-[#55c2d8]" />
                  {t("Direct")}
                </span>

                <span className="flex items-center gap-1.5 rounded-md border border-[#e7a64b]/20 bg-[#e7a64b]/5 px-2.5 py-1.5 text-[10px] text-[#e7a64b]">
                  <span className="size-2 rounded-full bg-[#e7a64b]" />
                  {t("Indirect")}
                </span>
              </div>
            </div>

            <div className="relative h-[520px] overflow-hidden rounded-xl border border-[#283241] bg-[#0d121b]">
              <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between border-b border-[#283241]/70 bg-[#131923]/80 px-4 py-2 backdrop-blur">
                <div className="flex items-center gap-2 text-[10px] text-[#8994a7]">
                  <span className="size-1.5 animate-pulse rounded-full bg-[#48b99a]" />
                  {t("Live dependency visualization")}
                </div>

                <span className="text-[10px] tabular-nums text-[#687589]">
                  {impactGraph.nodes.length} nodes · {impactGraph.edges.length} connections
                </span>
              </div>

{impactGraph.nodes.length > 0 ? (
  <ReactFlow
                  nodes={impactGraph.nodes}
                  edges={impactGraph.edges}
                  fitView
                  fitViewOptions={{
                    padding: 0.24,
                    minZoom: 0.12,
                    maxZoom: 0.9,
                  }}
                  minZoom={0.12}
                  maxZoom={1.6}
                  nodesDraggable={false}
                  nodesConnectable={false}
                  elementsSelectable={false}
                  onNodeClick={(_, node) => {
                    const clicked = nodes.find(
                      (item) => item.id === node.id
                    );

                    if (clicked) {
                      setSelectedPath(clicked.path);
                      setSearch("");
                    }
                  }}
                  proOptions={{ hideAttribution: true }}
                >
                  <Background
                    color="#344052"
                    gap={26}
                    size={1}
                    variant={BackgroundVariant.Dots}
                  />

                  <MiniMap
                    nodeStrokeWidth={3}
                    maskColor="rgba(13,18,27,0.78)"
                    nodeColor={(node) => {
                      const depth = depthByIdFallback(
                        node.id,
                        selectedNode.id,
                        impactedFiles,
                        nodes
                      );

                      return getNodeColor(depth).border;
                    }}
                    style={{
                      background: "#171d28",
                      border: "1px solid #344052",
                      borderRadius: "9px",
                    }}
                  />

                  <Controls
                    showInteractive={false}
                    style={{
                      background: "#171d28",
                      border: "1px solid #344052",
                      borderRadius: "9px",
                    }}
                  />
                </ReactFlow>
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <div className="flex size-16 items-center justify-center rounded-2xl border border-[#48b99a]/20 bg-[#48b99a]/10 text-[#48b99a]">
                    <CheckCircle2 size={30} />
                  </div>

                  <p className="mt-5 text-sm font-semibold text-white">
                    {t("No impact connections")}
                  </p>

                  <p className="mt-2 max-w-sm text-xs leading-6 text-[#8994a7]">
                    {t("This file has no detected dependent files to visualize. Select another file to explore its impact.")}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#687589]">
              <span>
                {t("Click a node to analyze its impact.")}
              </span>

              <button
                type="button"
                onClick={() => {
                  setSelectedPath(selectedNode.path);
                  setSearch("");
                }}
                className="flex items-center gap-1.5 rounded-md border border-[#344052] px-2.5 py-1.5 text-[#8994a7] transition hover:border-[#7595f5]/50 hover:text-white"
              >
                <RotateCcw size={11} />
                {t("Reset selection")}
              </button>
            </div>
          </div>

          {/* Affected Files */}
          <div>
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h4 className="text-sm font-semibold text-white">
                  {t("Affected Files")}
                </h4>

                <p className="mt-1 text-xs text-[#8994a7]">
                  {t("Files that depend on the selected file.")}
                </p>
              </div>

              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#687589]"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder={t("Search affected files...")}
                  className="w-full rounded-lg border border-[#344052] bg-[#10141c] py-2 pl-9 pr-3 text-xs text-white outline-none placeholder:text-[#687589] focus:border-[#7595f5] sm:w-64"
                />
              </div>
            </div>

            {filteredFiles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#344052] p-8 text-center">
                <CheckCircle2
                  size={24}
                  className="mx-auto text-[#48b99a]"
                />

                <p className="mt-3 text-sm font-medium text-white">
                  {impactedFiles.length === 0
                    ? t("No dependent files found")
                    : t("No matching files")}
                </p>

                <p className="mt-1 text-xs text-[#8994a7]">
                  {impactedFiles.length === 0
                    ? t("No other analyzed files import this file.")
                    : t("Try another search term.")}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredFiles.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => {
                      setSelectedPath(file.path);
                      setSearch("");
                    }}
                    className="w-full rounded-lg border border-[#283241] bg-[#10141c] p-4 text-left transition hover:border-[#7595f5] hover:bg-[#171d28] focus:outline-none focus:ring-2 focus:ring-[#7595f5]/40"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="mt-0.5 rounded-md bg-[#7595f5]/10 p-2 text-[#8ba5ff]">
                          <FileCode2 size={16} />
                        </div>

                        <div className="min-w-0">
                          <p className="break-all text-xs font-semibold text-white">
                            {file.path}
                          </p>

                          <p className="mt-1 text-[11px] text-[#687589]">
                            {file.depth === 1
                              ? t("Directly imports the selected file")
                              : t("{count} dependency steps away", { count: file.depth })}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`w-fit shrink-0 rounded-md border px-2.5 py-1.5 text-[10px] font-semibold ${
                          file.depth === 1
                            ? "border-[#55c2d8]/20 bg-[#55c2d8]/10 text-[#75d7e8]"
                            : "border-[#e7a64b]/20 bg-[#e7a64b]/10 text-[#e7a64b]"
                        }`}
                      >
                        {file.depth === 1 ? t("DIRECT") : t("INDIRECT")}
                      </span>
                    </div>

                    <div className="mt-3 flex items-start gap-2 border-t border-[#283241] pt-3">
                      <ArrowDownRight
                        size={14}
                        className="mt-0.5 shrink-0 text-[#687589]"
                      />

                      <p className="break-all text-[11px] leading-5 text-[#8994a7]">
                        <span className="text-[#687589]">
                          {t("Dependency path:")}{" "}
                        </span>

                        {file.chain
                          .slice()
                          .reverse()
                          .map(
                            (id) =>
                              nodes.find(
                                (node) => node.id === id
                              )?.label ?? id
                          )
                          .join(" ← ")}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function depthByIdFallback(
  id: string,
  selectedId: string,
  impactedFiles: ImpactedFile[],
  nodes: GraphNode[]
) {
  if (id === selectedId) return 0;

  const node = nodes.find((item) => item.id === id);

  if (!node) return 1;

  return (
    impactedFiles.find((file) => file.path === node.path)?.depth ?? 1
  );
}
