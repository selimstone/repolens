
"use client";

import { useEffect, useMemo, useState } from "react";
import dagre from "@dagrejs/dagre";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  MarkerType,
  Position,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  FileCode2,
  GitBranch,
  Layers3,
  Search,
  X,
} from "lucide-react";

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

type AnalyzedFile = {
  path: string;
  language?:
    | "javascript"
    | "typescript"
    | "jsx"
    | "tsx"
    | "python"
    | "java"
    | "go";
  lines: number;
  imports: string[];
  components: string[];
  stateHooks: number;
  jsxElements: number;
  functions: number;
  classes?: number;
  complexity?: number;
  hasErrors: boolean;
};

type Props = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  files: AnalyzedFile[];
};

type FilterMode = "all" | "connected" | "isolated";

const NODE_WIDTH = 220;
const NODE_HEIGHT = 94;

function normalizePath(value: string): string {
  return value.replace(/\\/g, "/").replace(/^\.?\//, "").replace(/\/+/g, "/");
}

function getExtension(path: string): string {
  const match = path.toLowerCase().match(/\.(tsx|ts|jsx|js|py|java|go)$/);
  return match?.[1] ?? "file";
}

function getExtensionColor(extension: string): string {
  switch (extension) {
    case "tsx":
      return "#8ba5ff";
    case "ts":
      return "#55c2d8";
    case "jsx":
      return "#b69cff";
    case "js":
      return "#e7a64b";
    case "py":
      return "#4db6ac";
    case "java":
      return "#e17887";
    case "go":
      return "#58a6d6";
    default:
      return "#8994a7";
  }
}

function getLanguageLabel(language?: string, extension?: string): string {
  const value = language || extension || "file";

  const labels: Record<string, string> = {
    javascript: "JavaScript",
    typescript: "TypeScript",
    jsx: "React JSX",
    tsx: "React TSX",
    python: "Python",
    java: "Java",
    go: "Go",
  };

  return labels[value] ?? value.toUpperCase();
}
function getFileName(path: string): string {
  return path.split("/").pop() || path;
}
function formatEdgeLabel(specifier: string): string {
  const normalized = specifier.replace(/\\/g, "/");
  const parts = normalized.split("/");
  const name = parts[parts.length - 1] || normalized;

  if (name.length > 22) {
    return `${name.slice(0, 19)}…`;
  }

  return name;
}

function ArchitectureExplorerContent({
  nodes,
  edges,
  files,
}: Props) {
  const { fitView } = useReactFlow();

  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  const fileMap = useMemo(() => {
    const map = new Map<string, AnalyzedFile>();

    for (const file of files) {
      map.set(normalizePath(file.path), file);
    }

    return map;
  }, [files]);

  /*
   * Her düğümün kimliği dosya yoludur.
   * Aynı dosya birden fazla kez gelirse tek düğüm olarak tutulur.
   * .ts / .tsx ayrımı yapılmaz; gelen bütün dosyalar eklenir.
   */
  const normalizedNodes = useMemo(() => {
    const unique = new Map<string, GraphNode>();

    for (const node of nodes) {
      const path = normalizePath(node.path || node.id);

      if (!path) continue;

      unique.set(path, {
        ...node,
        id: path,
        path,
        label: node.label || getFileName(path),
      });
    }

    return Array.from(unique.values());
  }, [nodes]);

  const nodeIds = useMemo(
    () => new Set(normalizedNodes.map((node) => node.id)),
    [normalizedNodes]
  );

  /*
   * Yalnızca gerçekten mevcut iki düğüm arasındaki bağlantılar çizilir.
   * Eksik hedefler bir dosyanın kendi düğümünün görünmesini engellemez.
   */
  const normalizedEdges = useMemo(() => {
    const unique = new Map<string, GraphEdge>();

    for (const edge of edges) {
      const source = normalizePath(edge.source);
      const target = normalizePath(edge.target);

      if (!nodeIds.has(source) || !nodeIds.has(target)) continue;

      const id = `${source}::${target}::${edge.specifier}`;

      unique.set(id, {
        ...edge,
        id,
        source,
        target,
      });
    }

    return Array.from(unique.values());
  }, [edges, nodeIds]);

  const degreeMap = useMemo(() => {
    const degree = new Map<string, number>();

    for (const node of normalizedNodes) {
      degree.set(node.id, 0);
    }

    for (const edge of normalizedEdges) {
      degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1);
      degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1);
    }

    return degree;
  }, [normalizedNodes, normalizedEdges]);

  const connectedNodeIds = useMemo(() => {
    const connected = new Set<string>();

    for (const edge of normalizedEdges) {
      connected.add(edge.source);
      connected.add(edge.target);
    }

    return connected;
  }, [normalizedEdges]);

  /*
   * Dagre bütün düğümleri yerleştirir.
   * Bağlantısız düğümler de graph içinde kaldığı için kaybolmaz.
   */
  const initialNodes = useMemo(() => {
    const graph = new dagre.graphlib.Graph();

    graph.setDefaultEdgeLabel(() => ({}));
    graph.setGraph({
      rankdir: "LR",
      nodesep: 75,
      ranksep: 125,
      marginx: 45,
      marginy: 45,
      ranker: "network-simplex",
    });

    for (const node of normalizedNodes) {
      graph.setNode(node.id, {
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      });
    }

    for (const edge of normalizedEdges) {
      graph.setEdge(edge.source, edge.target);
    }

    dagre.layout(graph);

    return normalizedNodes.map((node): Node => {
      const position = graph.node(node.id);
      const extension = getExtension(node.path);
      const color = getExtensionColor(extension);
      const file = fileMap.get(node.path);

      return {
        id: node.id,
        type: "default",
        position: {
          x: (position?.x ?? 0) - NODE_WIDTH / 2,
          y: (position?.y ?? 0) - NODE_HEIGHT / 2,
        },
        data: {
          label: (
            <div className="w-full min-w-0">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    color,
                    backgroundColor: `${color}18`,
                    border: `1px solid ${color}35`,
                  }}
                >
                  <FileCode2 size={16} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] font-semibold text-[#edf1f7]">
                    {getFileName(node.path)}
                  </div>
                  <div className="truncate text-[10px] text-[#8994a7]">
                    {node.path}
                  </div>
                </div>

                <span
                  className="rounded-md px-1.5 py-1 text-[9px] font-bold uppercase"
                  style={{
                    color,
                    backgroundColor: `${color}18`,
                  }}
                >
                  {extension}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#283241] pt-2">
                <span className="text-[10px] text-[#8994a7]">
                  Source file
                </span>
                <span className="text-[10px] font-medium text-[#b8c2d2]">
                  {file?.lines ?? node.lines} lines
                </span>
              </div>
            </div>
          ),
        },
        style: {
          width: NODE_WIDTH,
          minHeight: NODE_HEIGHT,
          padding: "11px",
          borderRadius: "12px",
          border: `1px solid ${color}55`,
          background: "#171d28",
          boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
        },
sourcePosition: Position.Right,
targetPosition: Position.Left,
      };
    });
  }, [normalizedNodes, normalizedEdges, fileMap]);

  const initialEdges = useMemo(() => {
    return normalizedEdges.map((edge): Edge => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: formatEdgeLabel(edge.specifier),
      type: "smoothstep",
      animated: false,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: "#7595f5",
        width: 16,
        height: 16,
      },
      style: {
        stroke: "#536b9d",
        strokeWidth: 1.5,
      },
labelStyle: {
  fill: "#c4cede",
  fontSize: 9,
  fontWeight: 500,
},
labelBgStyle: {
  fill: "#171d28",
  fillOpacity: 1,
},
labelBgPadding: [7, 4],
labelBgBorderRadius: 5,
    }));
  }, [normalizedEdges]);

  const [flowNodes, setFlowNodes, onNodesChange] =
    useNodesState(initialNodes);

  const [flowEdges, setFlowEdges, onEdgesChange] =
    useEdgesState(initialEdges);

  /*
   * Yeni analiz geldiğinde graph state'i tamamen yenilenir.
   */
  useEffect(() => {
    setFlowNodes(initialNodes);
    setFlowEdges(initialEdges);
    setSelectedPath(null);
    setHoveredNodeId(null);
    setHoveredEdgeId(null);
  }, [initialNodes, initialEdges, setFlowNodes, setFlowEdges]);

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase("en");

  const filteredNodeIds = useMemo(() => {
    return new Set(
      normalizedNodes
        .filter((node) => {
          const matchesSearch =
            !normalizedSearch ||
            node.path.toLocaleLowerCase("en").includes(normalizedSearch) ||
            node.label.toLocaleLowerCase("en").includes(normalizedSearch);

          const matchesMode =
            filterMode === "all" ||
            (filterMode === "connected" &&
              connectedNodeIds.has(node.id)) ||
            (filterMode === "isolated" &&
              !connectedNodeIds.has(node.id));

          return matchesSearch && matchesMode;
        })
        .map((node) => node.id)
    );
  }, [
    normalizedNodes,
    normalizedSearch,
    filterMode,
    connectedNodeIds,
  ]);

  const visibleNodes = useMemo(() => {
    const selectedConnections = new Set<string>();

    if (selectedPath) {
      selectedConnections.add(selectedPath);

      for (const edge of normalizedEdges) {
        if (edge.source === selectedPath) {
          selectedConnections.add(edge.target);
        }

        if (edge.target === selectedPath) {
          selectedConnections.add(edge.source);
        }
      }
    }

    return flowNodes
      .filter((node) => filteredNodeIds.has(node.id))
      .map((node) => {
        const isSelected = node.id === selectedPath;
        const isConnected =
          selectedConnections.has(node.id) && !isSelected;
        const isHovered = node.id === hoveredNodeId;

        return {
          ...node,
          selected: isSelected,
          style: {
            ...node.style,
            opacity:
              selectedPath && !isSelected && !isConnected ? 0.3 : 1,
            border:
              isSelected
                ? "1px solid #7595f5"
                : node.style?.border,
            boxShadow:
              isSelected || isHovered
                ? "0 0 0 2px rgba(117,149,245,0.18), 0 10px 30px rgba(0,0,0,0.28)"
                : node.style?.boxShadow,
            transition: "opacity 160ms ease, box-shadow 160ms ease",
          },
        };
      });
  }, [
    flowNodes,
    filteredNodeIds,
    selectedPath,
    normalizedEdges,
    hoveredNodeId,
  ]);

  const visibleEdges = useMemo(() => {
    return flowEdges
      .filter(
        (edge) =>
          filteredNodeIds.has(edge.source) &&
          filteredNodeIds.has(edge.target)
      )
      .map((edge) => {
        const isActive =
          (selectedPath !== null &&
            (edge.source === selectedPath ||
              edge.target === selectedPath)) ||
          edge.id === hoveredEdgeId;

        return {
          ...edge,
          animated: isActive,
          style: {
            ...edge.style,
            stroke: isActive ? "#8ba5ff" : "#536b9d",
            strokeWidth: isActive ? 2.3 : 1.5,
            opacity: selectedPath && !isActive ? 0.2 : 1,
          },
          labelStyle: {
            ...edge.labelStyle,
            fill: isActive ? "#dce5ff" : "#aab8d2",
          },
        };
      });
  }, [flowEdges, filteredNodeIds, selectedPath, hoveredEdgeId]);

  /*
   * Görünür düğümler değiştiğinde viewport yeniden ayarlanır.
   * Boş graph için fitView çağrılmaz.
   */
  useEffect(() => {
    if (visibleNodes.length === 0) return;

    const frame = requestAnimationFrame(() => {
      fitView({
        nodes: visibleNodes,
        padding: 0.2,
        duration: 350,
        minZoom: 0.15,
        maxZoom: 1.15,
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [visibleNodes.length, fitView]);

  const selectedFile = selectedPath
    ? fileMap.get(selectedPath) ?? null
    : null;

  const selectedNode = selectedPath
    ? normalizedNodes.find((node) => node.id === selectedPath) ?? null
    : null;

  const incomingEdges = selectedPath
    ? normalizedEdges.filter((edge) => edge.target === selectedPath)
    : [];

  const outgoingEdges = selectedPath
    ? normalizedEdges.filter((edge) => edge.source === selectedPath)
    : [];

  const connectedFiles = selectedPath
    ? new Set([
        ...incomingEdges.map((edge) => edge.source),
        ...outgoingEdges.map((edge) => edge.target),
      ])
    : new Set<string>();

  const clearFilters = () => {
    setSearchQuery("");
    setFilterMode("all");
    setSelectedPath(null);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#283241] bg-[#10141c]">
      <div className="flex flex-col gap-4 border-b border-[#283241] p-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#7595f5]/20 bg-[#7595f5]/10 text-[#8ba5ff]">
              <GitBranch size={17} />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#edf1f7]">
                Architecture Explorer
              </h3>
              <p className="mt-0.5 text-[11px] text-[#8994a7]">
                Explore files and their dependencies.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-[#283241] bg-[#171d28] px-3 py-2 text-xs text-[#b8c2d2]">
            <Layers3 size={14} className="text-[#8ba5ff]" />
            <span>
              Showing{" "}
              <strong className="text-[#edf1f7]">
                {visibleNodes.length}
              </strong>{" "}
              of{" "}
              <strong className="text-[#edf1f7]">
                {normalizedNodes.length}
              </strong>{" "}
              files
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[#283241] bg-[#171d28] px-3 py-2 text-xs text-[#b8c2d2]">
            <GitBranch size={14} className="text-[#8ba5ff]" />
            <span>
              <strong className="text-[#edf1f7]">
                {visibleEdges.length}
              </strong>{" "}
              connections
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-b border-[#283241] p-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8994a7]"
          />
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search files or paths..."
            className="h-10 w-full rounded-lg border border-[#283241] bg-[#171d28] pl-9 pr-9 text-xs text-[#edf1f7] outline-none transition placeholder:text-[#687487] focus:border-[#7595f5]/60"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8994a7] hover:text-white"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "All files"],
              ["connected", "Connected"],
              ["isolated", "Isolated"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilterMode(value)}
              className={`rounded-lg border px-3 py-2 text-[11px] font-medium transition ${
                filterMode === value
                  ? "border-[#7595f5]/40 bg-[#7595f5]/10 text-[#a9bcff]"
                  : "border-[#283241] bg-[#171d28] text-[#8994a7] hover:border-[#46536a] hover:text-[#edf1f7]"
              }`}
            >
              {label}
            </button>
          ))}

          {(searchQuery || filterMode !== "all" || selectedPath) && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg px-2.5 py-2 text-[11px] text-[#8994a7] transition hover:text-white"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="grid min-h-[620px] grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative min-h-[620px] bg-[#10141c]">
          {normalizedNodes.length === 0 ? (
            <div className="flex min-h-[620px] flex-col items-center justify-center px-6 text-center">
              <Boxes size={34} className="mb-3 text-[#53627a]" />
              <h4 className="text-sm font-semibold text-[#edf1f7]">
                No files to display
              </h4>
              <p className="mt-1 max-w-sm text-xs leading-5 text-[#8994a7]">
No supported JavaScript, TypeScript, Python, Java or Go files were found in this repository.
              </p>
            </div>
          ) : visibleNodes.length === 0 ? (
            <div className="flex min-h-[620px] flex-col items-center justify-center px-6 text-center">
              <Search size={30} className="mb-3 text-[#53627a]" />
              <h4 className="text-sm font-semibold text-[#edf1f7]">
                No matching files
              </h4>
              <p className="mt-1 text-xs text-[#8994a7]">
                Try another search or change the active filter.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-lg border border-[#7595f5]/30 bg-[#7595f5]/10 px-3 py-2 text-xs font-medium text-[#a9bcff] hover:bg-[#7595f5]/15"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <ReactFlow
              nodes={visibleNodes}
              edges={visibleEdges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={(_, node) => setSelectedPath(node.id)}
              onNodeMouseEnter={(_, node) => setHoveredNodeId(node.id)}
              onNodeMouseLeave={() => setHoveredNodeId(null)}
              onEdgeMouseEnter={(_, edge) => setHoveredEdgeId(edge.id)}
              onEdgeMouseLeave={() => setHoveredEdgeId(null)}
              onPaneClick={() => setSelectedPath(null)}
              fitView
              fitViewOptions={{
                padding: 0.2,
                minZoom: 0.15,
                maxZoom: 1.15,
              }}
              minZoom={0.1}
              maxZoom={2}
              defaultEdgeOptions={{
                type: "smoothstep",
              }}
              proOptions={{ hideAttribution: true }}
              className="bg-[#10141c]"
            >
              <Background
                color="#283241"
                gap={22}
                size={1}
              />
<Controls
  position="top-right"
  showInteractive={false}
  className="!overflow-hidden !rounded-lg !border !border-[#283241] !bg-[#171d28] [&>button]:!border-[#283241] [&>button]:!bg-[#171d28] [&>button]:!fill-[#b8c2d2] [&>button:hover]:!bg-[#283241]"
/>
              <MiniMap
                nodeColor={(node) => {
                  const extension = getExtension(
                    String(node.id)
                  );
                  return getExtensionColor(extension);
                }}
                maskColor="rgba(10,14,21,0.72)"
                className="!border !border-[#283241] !bg-[#171d28]"
              />
            </ReactFlow>
          )}

          <div className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-3 rounded-lg border border-[#283241] bg-[#171d28]/95 px-3 py-2 backdrop-blur">
            {[
  ["tsx", "#8ba5ff"],
  ["ts", "#55c2d8"],
  ["jsx", "#b69cff"],
  ["js", "#e7a64b"],
  ["py", "#4db6ac"],
  ["java", "#e17887"],
  ["go", "#58a6d6"],
].map(([extension, color]) => (
              <div
                key={extension}
                className="flex items-center gap-1.5"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="text-[10px] uppercase text-[#8994a7]">
                  {extension}
                </span>
              </div>
            ))}
          </div>
        </div>

        <aside className="border-t border-[#283241] bg-[#141a24] xl:border-l xl:border-t-0">
          {selectedNode ? (
            <div className="flex h-full flex-col">
              <div className="border-b border-[#283241] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="rounded-md border border-[#7595f5]/20 bg-[#7595f5]/10 px-2 py-1 text-[9px] font-bold uppercase text-[#a9bcff]">
                        Selected file
                      </span>
                      <span
  className="rounded-md px-2 py-1 text-[9px] font-bold uppercase"
  style={{
    color: getExtensionColor(getExtension(selectedNode.path)),
    backgroundColor: `${getExtensionColor(getExtension(selectedNode.path))}18`,
  }}
>
  {getLanguageLabel(
    selectedFile?.language,
    getExtension(selectedNode.path)
  )}
</span>
                      {selectedFile?.hasErrors && (
                        <span className="rounded-md border border-[#e17887]/20 bg-[#e17887]/10 px-2 py-1 text-[9px] font-semibold text-[#e99aa5]">
                          Parse errors
                        </span>
                      )}
                    </div>

                    <h4 className="break-words text-sm font-semibold text-[#edf1f7]">
                      {getFileName(selectedNode.path)}
                    </h4>
                    <p className="mt-1 break-all text-[10px] leading-4 text-[#8994a7]">
                      {selectedNode.path}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPath(null)}
                    className="rounded-md p-1.5 text-[#8994a7] hover:bg-[#283241] hover:text-white"
                    aria-label="Close file details"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-4">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-[#283241] bg-[#171d28] p-3">
                    <div className="flex items-center gap-1.5 text-[#8994a7]">
                      <FileCode2 size={13} />
                      <span className="text-[10px]">Lines</span>
                    </div>
                    <p className="mt-2 text-lg font-semibold text-[#edf1f7]">
                      {selectedFile?.lines ?? selectedNode.lines}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#283241] bg-[#171d28] p-3">
                    <div className="flex items-center gap-1.5 text-[#8994a7]">
                      <GitBranch size={13} />
                      <span className="text-[10px]">Connections</span>
                    </div>
                    <p className="mt-2 text-lg font-semibold text-[#edf1f7]">
                      {connectedFiles.size}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#283241] bg-[#171d28] p-3">
                    <div className="flex items-center gap-1.5 text-[#8994a7]">
                      <Activity size={13} />
                      <span className="text-[10px]">Functions</span>
                    </div>
                    <p className="mt-2 text-lg font-semibold text-[#edf1f7]">
                      {selectedFile?.functions ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#283241] bg-[#171d28] p-3">
                    <div className="flex items-center gap-1.5 text-[#8994a7]">
                      <Boxes size={13} />
                      <span className="text-[10px]">Components</span>
                    </div>
                    <p className="mt-2 text-lg font-semibold text-[#edf1f7]">
                      {selectedFile?.components.length ?? 0}
                    </p>
                  </div>
                </div>

                <section>
                  <div className="mb-2 flex items-center justify-between">
                    <h5 className="text-[11px] font-semibold text-[#edf1f7]">
                      Dependencies
                    </h5>
                    <span className="text-[10px] text-[#8994a7]">
                      {outgoingEdges.length} outgoing
                    </span>
                  </div>

                  {outgoingEdges.length > 0 ? (
                    <div className="space-y-1.5">
                      {outgoingEdges.map((edge) => (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => setSelectedPath(edge.target)}
                          className="flex w-full items-center gap-2 rounded-lg border border-[#283241] bg-[#171d28] p-2.5 text-left transition hover:border-[#7595f5]/40"
                        >
                          <ArrowUpRight
                            size={13}
                            className="shrink-0 text-[#8ba5ff]"
                          />
                          <span className="min-w-0 flex-1 truncate text-[10px] text-[#c4cede]">
                            {getFileName(edge.target)}
                          </span>
                          <span className="max-w-[100px] truncate text-[9px] text-[#687487]">
                            {edge.specifier}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-lg border border-dashed border-[#283241] px-3 py-3 text-[10px] text-[#687487]">
                      This file does not import any analyzed local files.
                    </p>
                  )}
                </section>

                <section>
                  <div className="mb-2 flex items-center justify-between">
                    <h5 className="text-[11px] font-semibold text-[#edf1f7]">
                      Used by
                    </h5>
                    <span className="text-[10px] text-[#8994a7]">
                      {incomingEdges.length} incoming
                    </span>
                  </div>

                  {incomingEdges.length > 0 ? (
                    <div className="space-y-1.5">
                      {incomingEdges.map((edge) => (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => setSelectedPath(edge.source)}
                          className="flex w-full items-center gap-2 rounded-lg border border-[#283241] bg-[#171d28] p-2.5 text-left transition hover:border-[#7595f5]/40"
                        >
                          <ArrowDownRight
                            size={13}
                            className="shrink-0 text-[#48b99a]"
                          />
                          <span className="min-w-0 flex-1 truncate text-[10px] text-[#c4cede]">
                            {getFileName(edge.source)}
                          </span>
                          <span className="max-w-[100px] truncate text-[9px] text-[#687487]">
                            {edge.specifier}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-lg border border-dashed border-[#283241] px-3 py-3 text-[10px] text-[#687487]">
                      No analyzed files import this file.
                    </p>
                  )}
                </section>

                <section>
                  <h5 className="mb-2 text-[11px] font-semibold text-[#edf1f7]">
                    Detected components
                  </h5>

                  {selectedFile?.components.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedFile.components.map((component) => (
                        <span
                          key={component}
                          className="rounded-md border border-[#b69cff]/20 bg-[#b69cff]/10 px-2 py-1 text-[10px] text-[#c6afff]"
                        >
                          {component}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[10px] text-[#687487]">
                      No React components detected.
                    </p>
                  )}
                </section>

<section>
  <h5 className="mb-2 text-[11px] font-semibold text-[#edf1f7]">
    File metrics
  </h5>

  <div className="space-y-2 rounded-lg border border-[#283241] bg-[#171d28] p-3">
    {[
      ...(selectedFile?.language === "python" ||
      selectedFile?.language === "java" ||
      selectedFile?.language === "go"
        ? [
            ["Classes / Structs", selectedFile?.classes ?? 0],
            ["Complexity", selectedFile?.complexity ?? 0],
          ]
        : [
            ["JSX elements", selectedFile?.jsxElements ?? 0],
            ["State hooks", selectedFile?.stateHooks ?? 0],
            ["Classes", selectedFile?.classes ?? 0],
            ["Complexity", selectedFile?.complexity ?? 0],
          ]),
      ["Functions", selectedFile?.functions ?? 0],
      ["Imports", selectedFile?.imports.length ?? 0],
    ].map(([label, value]) => (
      <div
        key={String(label)}
        className="flex items-center justify-between"
      >
        <span className="text-[10px] text-[#8994a7]">
          {label}
        </span>

        <span className="text-[10px] font-semibold text-[#edf1f7]">
          {value}
        </span>
      </div>
    ))}
  </div>
</section>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[400px] flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#7595f5]/20 bg-[#7595f5]/10 text-[#8ba5ff]">
                <FileCode2 size={21} />
              </div>

              <h4 className="text-xs font-semibold text-[#edf1f7]">
                File Inspector
              </h4>

              <p className="mt-2 max-w-[210px] text-[10px] leading-5 text-[#8994a7]">
                Select a file in the graph to inspect its metrics,
                dependencies, components and relationships.
              </p>

              <div className="mt-5 flex items-center gap-2 text-[10px] text-[#687487]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#48b99a]" />
                {normalizedNodes.length} files analyzed
              </div>
            </div>
          )}
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#283241] px-4 py-3">
        <p className="text-[10px] text-[#687487]">
          Select a node to explore its dependencies.
        </p>
        <p className="text-[10px] text-[#687487]">
          {normalizedNodes.length} nodes · {normalizedEdges.length} edges
        </p>
      </div>
    </div>
  );
}

export default function ArchitectureExplorer(props: Props) {
  return (
    <ReactFlowProvider>
      <ArchitectureExplorerContent {...props} />
    </ReactFlowProvider>
  );
}
