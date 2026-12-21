
"use client";

import { useMemo, useState } from "react";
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
} from "lucide-react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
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

export default function ImpactAnalysis({
  nodes,
  edges,
}: ImpactAnalysisProps) {
  const [selectedPath, setSelectedPath] = useState("");
  const [search, setSearch] = useState("");

  const selectedNode =
    nodes.find(
      (node) =>
        node.path === selectedPath || node.id === selectedPath
    ) ?? nodes[0];

  const impactedFiles = useMemo(() => {
    if (!selectedNode) return [];

    const visited = new Set<string>([selectedNode.id]);
    const queue: { id: string; chain: string[] }[] = [
      { id: selectedNode.id, chain: [selectedNode.id] },
    ];

    const results: ImpactedFile[] = [];

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;

      // source imports target.
      // A changed target can affect its importing source files.
      const dependents = edges.filter(
        (edge) => edge.target === current.id
      );

      for (const edge of dependents) {
        if (visited.has(edge.source)) continue;

        visited.add(edge.source);

        const nextChain = [...current.chain, edge.source];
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
      (a, b) => a.depth - b.depth || a.path.localeCompare(b.path)
    );
  }, [selectedNode, nodes, edges]);

  const directImpacts = impactedFiles.filter(
    (file) => file.depth === 1
  );

  const indirectImpacts = impactedFiles.filter(
    (file) => file.depth > 1
  );
  
  const maximumDependencyDepth = impactedFiles.reduce(
    (maximum, file) => Math.max(maximum, file.depth),
    0
  );


  const filteredFiles = impactedFiles.filter((file) =>
    file.path.toLowerCase().includes(search.toLowerCase())
  );


  const impactGraph = useMemo(() => {
    if (!selectedNode) {
      return {
        nodes: [] as Node[],
        edges: [] as Edge[],
      };
    }

    // Determine the shortest impact depth for every affected file.
    const depthById = new Map<string, number>();
    depthById.set(selectedNode.id, 0);

    for (const file of impactedFiles) {
      const id = nodes.find((node) => node.path === file.path)?.id;

      if (id) {
        const currentDepth = depthById.get(id);

        if (currentDepth === undefined || file.depth < currentDepth) {
          depthById.set(id, file.depth);
        }
      }
    }

    // Group files by their impact depth.
    const groups = new Map<number, string[]>();

    for (const [id, depth] of depthById.entries()) {
      const group = groups.get(depth) ?? [];
      group.push(id);
      groups.set(depth, group);
    }

    const graphNodes: Node[] = [];

    for (const [depth, ids] of groups.entries()) {
      const sortedIds = [...ids].sort((a, b) => {
        const aPath = nodes.find((node) => node.id === a)?.path ?? a;
        const bPath = nodes.find((node) => node.id === b)?.path ?? b;

        return aPath.localeCompare(bPath);
      });

      sortedIds.forEach((id, index) => {
        const original = nodes.find((node) => node.id === id);
        const isSelected = depth === 0;
        const isDirect = depth === 1;

        graphNodes.push({
          id,
          position: {
            x: depth * 310,
            y: (index - (sortedIds.length - 1) / 2) * 125,
          },
          data: {
            label: original?.path ?? id,
          },
          style: {
            width: 240,
            padding: "14px",
            borderRadius: "10px",
            background: isSelected
              ? "#1c2d50"
              : isDirect
                ? "#172b35"
                : "#30291e",
            border: `1px solid ${
              isSelected
                ? "#7595f5"
                : isDirect
                  ? "#55c2d8"
                  : "#e7a64b"
            }`,
            color: isSelected ? "#ffffff" : "#dce4ef",
            fontSize: "11px",
            fontWeight: isSelected ? 700 : 500,
            whiteSpace: "normal",
            overflowWrap: "anywhere",
            lineHeight: 1.6,
            boxShadow: isSelected
              ? "0 0 20px rgba(117,149,245,0.15)"
              : "none",
          },
        });
      });
    }

    // Original dependency direction:
    // source imports target.
    //
    // Impact propagation direction:
    // target affects source.
    //
    // Reverse the original edges for the impact visualization.
    const graphEdges: Edge[] = [];
    const edgeIds = new Set<string>();

    for (const edge of edges) {
      const isSourceIncluded = depthById.has(edge.source);
      const isTargetIncluded = depthById.has(edge.target);

      if (!isSourceIncluded || !isTargetIncluded) continue;

      const source = edge.target;
      const target = edge.source;
      const edgeId = `${source}->${target}`;

      if (edgeIds.has(edgeId)) continue;

      edgeIds.add(edgeId);

      graphEdges.push({
        id: edgeId,
        source,
        target,
        type: "smoothstep",
        animated: true,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: "#7595f5",
        },
        style: {
          stroke: "#7595f5",
          strokeWidth: 1.8,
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
        <GitBranch size={28} className="mx-auto text-[#687589]" />
        <p className="mt-4 text-sm font-medium">
          No dependency data available
        </p>
        <p className="mt-2 text-xs text-[#8994a7]">
          Run repository analysis to calculate file impact.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* File selection */}
      <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <label className="mb-2 block text-xs font-medium text-[#8994a7]">
            Select a file to analyze
          </label>

          <div className="relative">
            <FileCode2
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#687589]"
            />

            <select
              value={selectedNode?.path ?? ""}
              onChange={(event) => setSelectedPath(event.target.value)}
              className="w-full appearance-none rounded-lg border border-[#344052] bg-[#10141c] py-3 pl-10 pr-10 text-sm text-white outline-none transition focus:border-[#7595f5]"
            >
              {nodes
                .slice()
                .sort((a, b) => a.path.localeCompare(b.path))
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
            ? "No impact detected"
            : `${impactLevel} impact`}
        </div>
      </div>

      {selectedNode && (
        <>
          {/* Summary */}
          <div className="rounded-xl border border-[#344052] bg-[#10141c] p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-[#7595f5]/10 p-2 text-[#8ba5ff]">
                <FileCode2 size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#8994a7]">
                  Analyzing changes in
                </p>
                <p className="mt-1 break-all text-sm font-semibold text-white">
                  {selectedNode.path}
                </p>
                <p className="mt-1 text-xs text-[#687589]">
                  {selectedNode.lines} lines of code
                </p>
              </div>
            </div>
          </div>


  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <div className="rounded-lg border border-[#283241] bg-[#10141c] p-4">
      <p className="text-xs text-[#8994a7]">Total Affected</p>
      <p className="mt-2 text-2xl font-bold text-white">
        {impactedFiles.length}
      </p>
    </div>

    <div className="rounded-lg border border-[#283241] bg-[#10141c] p-4">
      <p className="text-xs text-[#8994a7]">Directly Affected</p>
      <p className="mt-2 text-2xl font-bold text-[#8ba5ff]">
        {directImpacts.length}
      </p>
    </div>

    <div className="rounded-lg border border-[#283241] bg-[#10141c] p-4">
      <p className="text-xs text-[#8994a7]">Indirectly Affected</p>
      <p className="mt-2 text-2xl font-bold text-[#e7a64b]">
        {indirectImpacts.length}
      </p>
    </div>

    <div className="rounded-lg border border-[#283241] bg-[#10141c] p-4">
      <p className="text-xs text-[#8994a7]">
        Maximum Dependency Depth
      </p>
      <p className="mt-2 text-2xl font-bold text-white">
        {maximumDependencyDepth}
      </p>
      <p className="mt-1 text-[10px] text-[#687589]">
        Dependency steps
      </p>
    </div>
  </div>


          {/* Impact explanation */}
          <div className="flex items-start gap-3 rounded-lg border border-[#7595f5]/20 bg-[#7595f5]/5 p-4">
            <AlertTriangle
              size={17}
              className="mt-0.5 shrink-0 text-[#8ba5ff]"
            />
            <p className="text-xs leading-5 text-[#aab6ca]">
              Changing this file may affect{" "}
              <span className="font-semibold text-white">
                {impactedFiles.length} other{" "}
                {impactedFiles.length === 1 ? "file" : "files"}.
              </span>{" "}
              Results are based on the repository's detected import
              relationships, not a runtime execution test.
            </p>
          </div>

{/* Visual Impact Graph */}
<div>
  <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
    <div>
      <h4 className="text-sm font-semibold text-white">
        Visual Impact Map
      </h4>
      <p className="mt-1 text-xs text-[#8994a7]">
        Explore how changes propagate through your codebase.
      </p>
    </div>

    <div className="flex flex-wrap gap-3 text-[10px]">
      <span className="flex items-center gap-1.5 text-[#9bb2ff]">
        <span className="h-2 w-2 rounded-full bg-[#7595f5]" />
        Selected
      </span>

      <span className="flex items-center gap-1.5 text-[#55c2d8]">
        <span className="h-2 w-2 rounded-full bg-[#55c2d8]" />
        Direct
      </span>

      <span className="flex items-center gap-1.5 text-[#e7a64b]">
        <span className="h-2 w-2 rounded-full bg-[#e7a64b]" />
        Indirect
      </span>
    </div>
  </div>

  <div className="h-[460px] overflow-hidden rounded-xl border border-[#283241] bg-[#10141c]">
    {impactedFiles.length > 0 ? (
      <ReactFlow
        nodes={impactGraph.nodes}
        edges={impactGraph.edges}
        fitView
        fitViewOptions={{ padding: 0.2, minZoom: 0.15, maxZoom: 1 }}
        minZoom={0.15}
        maxZoom={1.5}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#283241" gap={22} size={1} />
        <MiniMap
          nodeStrokeWidth={3}
          maskColor="rgba(16,20,28,0.75)"
          style={{
            background: "#171d28",
            border: "1px solid #344052",
          }}
        />
        <Controls
          showInteractive={false}
          style={{
            background: "#171d28",
            border: "1px solid #344052",
          }}
        />
      </ReactFlow>
    ) : (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <CheckCircle2 size={30} className="text-[#48b99a]" />
        <p className="mt-4 text-sm font-medium text-white">
          No impact connections
        </p>
        <p className="mt-2 text-xs text-[#8994a7]">
          This file has no detected dependent files to visualize.
        </p>
      </div>
    )}
  </div>
</div>

          {/* Affected files */}
          <div>
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h4 className="text-sm font-semibold text-white">
                  Affected Files
                </h4>
                <p className="mt-1 text-xs text-[#8994a7]">
                  Files that depend on the selected file.
                </p>
              </div>

              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#687589]"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search affected files..."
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
                    ? "No dependent files found"
                    : "No matching files"}
                </p>
                <p className="mt-1 text-xs text-[#8994a7]">
                  {impactedFiles.length === 0
                    ? "No other analyzed files import this file."
                    : "Try another search term."}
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
                              ? "Directly imports the selected file"
                              : `${file.depth} dependency steps away`}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`w-fit shrink-0 rounded-md border px-2.5 py-1.5 text-[10px] font-semibold ${
                          file.depth === 1
                            ? "border-[#7595f5]/20 bg-[#7595f5]/10 text-[#9bb2ff]"
                            : "border-[#e7a64b]/20 bg-[#e7a64b]/10 text-[#e7a64b]"
                        }`}
                      >
                        {file.depth === 1 ? "DIRECT" : "INDIRECT"}
                      </span>
                    </div>

                    <div className="mt-3 flex items-start gap-2 border-t border-[#283241] pt-3">
                      <ArrowDownRight
                        size={14}
                        className="mt-0.5 shrink-0 text-[#687589]"
                      />
                      <p className="break-all text-[11px] leading-5 text-[#8994a7]">
                        <span className="text-[#687589]">
                          Dependency path:{" "}
                        </span>
                        {file.chain
                          .slice()
                          .reverse()
                          .map(
                            (id) =>
                              nodes.find((node) => node.id === id)?.label ??
                              id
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
