
import ts from "typescript";
import { analyzePolyglotFiles } from "./polyglot-analyzer";

export type SourceFileInput = {
  path: string;
  content: string;
};

type PathMapping = {
  pattern: string;
  targets: string[];
};

type AnalyzedFile = {
  path: string;
  language:
    | "rust"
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
  classes: number;
  complexity: number;
  parseErrors: {
    message: string;
    line: number | null;
    column: number | null;
  }[];
  hasErrors: boolean;
};

const LARGE_FILE_THRESHOLD = 300;
const HIGH_COMPLEXITY_THRESHOLD = 20;

function normalizePath(filePath: string): string {
  const parts: string[] = [];

  for (const part of filePath.replace(/\\/g, "/").split("/")) {
    if (!part || part === ".") continue;

    if (part === "..") {
      parts.pop();
    } else {
      parts.push(part);
    }
  }

  return parts.join("/");
}

function getPathMappings(tsconfigContent: string | null): {
  baseUrl: string;
  mappings: PathMapping[];
} {
  if (!tsconfigContent) {
    return { baseUrl: "", mappings: [] };
  }

  const parsed = ts.parseConfigFileTextToJson(
    "tsconfig.json",
    tsconfigContent
  );

  if (parsed.error || !parsed.config) {
    return { baseUrl: "", mappings: [] };
  }

  const options = parsed.config.compilerOptions ?? {};

  const baseUrl =
    typeof options.baseUrl === "string"
      ? normalizePath(options.baseUrl)
      : "";

  const paths = options.paths ?? {};

  const mappings: PathMapping[] = Object.entries(paths)
    .filter(
      ([pattern, targets]) =>
        typeof pattern === "string" &&
        Array.isArray(targets) &&
        targets.every((target) => typeof target === "string")
    )
    .map(([pattern, targets]) => ({
      pattern,
      targets: targets as string[],
    }));

  return { baseUrl, mappings };
}

function matchPathPattern(
  pattern: string,
  specifier: string
): string | null {
  const wildcardIndex = pattern.indexOf("*");

  if (wildcardIndex === -1) {
    return pattern === specifier ? "" : null;
  }

  const prefix = pattern.slice(0, wildcardIndex);
  const suffix = pattern.slice(wildcardIndex + 1);

  if (
    !specifier.startsWith(prefix) ||
    !specifier.endsWith(suffix) ||
    specifier.length < prefix.length + suffix.length
  ) {
    return null;
  }

  return specifier.slice(
    prefix.length,
    specifier.length - suffix.length
  );
}

function getImportCandidates(
  importer: string,
  specifier: string,
  baseUrl: string,
  mappings: PathMapping[]
): string[] {
  const candidates: string[] = [];

  if (specifier.startsWith(".")) {
    const importerParts = importer.split("/");
    importerParts.pop();

    candidates.push(
      normalizePath([...importerParts, specifier].join("/"))
    );

    return candidates;
  }

  for (const mapping of mappings) {
    const matchedValue = matchPathPattern(
      mapping.pattern,
      specifier
    );

    if (matchedValue === null) continue;

    for (const target of mapping.targets) {
      const substituted = target.replace("*", matchedValue);

      candidates.push(
        normalizePath(
          [baseUrl, substituted].filter(Boolean).join("/")
        )
      );
    }
  }

  return [...new Set(candidates)];
}

function resolveImport(
  importer: string,
  specifier: string,
  filePaths: Set<string>,
  baseUrl: string,
  mappings: PathMapping[]
): string | null {
  const basePaths = getImportCandidates(
    importer,
    specifier,
    baseUrl,
    mappings
  );

  const extensions = [".ts", ".tsx", ".js", ".jsx"];

  for (const basePath of basePaths) {
    const candidates = [
      basePath,
      ...extensions.map((ext) => basePath + ext),
      ...extensions.map((ext) => `${basePath}/index${ext}`),
    ];

    for (const candidate of candidates) {
      if (filePaths.has(candidate)) {
        return candidate;
      }
    }
  }

  return null;
}

function getDirectory(filePath: string): string {
  const parts = filePath.split("/");
  parts.pop();
  return parts.join("/");
}

function resolvePythonImport(
  importer: string,
  specifier: string,
  filePaths: Set<string>
): string[] {
  let moduleName = specifier.trim();
  let baseParts = getDirectory(importer).split("/").filter(Boolean);

  if (!moduleName) return [];

  if (moduleName.startsWith(".")) {
    const dots = moduleName.match(/^\.+/)?.[0].length ?? 0;

    for (let index = 1; index < dots; index++) {
      baseParts.pop();
    }

    moduleName = moduleName.slice(dots);
  } else {
    baseParts = [];
  }

  const moduleParts = moduleName.split(".").filter(Boolean);
  const fullParts = [...baseParts, ...moduleParts];

  if (fullParts.length === 0) return [];

  const candidates: string[] = [];

  for (let index = fullParts.length; index > 0; index--) {
    const modulePath = fullParts.slice(0, index).join("/");

    candidates.push(
      `${modulePath}.py`,
      `${modulePath}/__init__.py`
    );
  }

  return [...new Set(candidates)].filter((candidate) =>
    filePaths.has(candidate)
  );
}

function resolveJavaImport(
  specifier: string,
  filePaths: Set<string>
): string[] {
  const isWildcardImport = specifier.trim().endsWith(".*");
  const normalized = specifier
    .replace(/^static\s+/, "")
    .replace(/\s+/g, "")
    .replace(/\.\*$/, "");
  if (!normalized) return [];

  const candidates: string[] = [];
  if (isWildcardImport) {
    const directory = normalized.replace(/\./g, "/");
    for (const filePath of filePaths) {
      const fileDirectory = getDirectory(filePath);
      if (filePath.endsWith(".java") &&
          (fileDirectory === directory || fileDirectory.endsWith(`/${directory}`))) {
        candidates.push(filePath);
      }
    }
    return [...new Set(candidates)];
  }

  const parts = normalized.split(".");
  // Java sources can live below src/main/java or src/test/java.
  for (let index = parts.length; index > 0; index--) {
    const candidate = `${parts.slice(0, index).join("/")}.java`;
    const matches = [...filePaths].filter((filePath) =>
      filePath.endsWith(".java") &&
      (filePath === candidate || filePath.endsWith(`/${candidate}`))
    );
    if (matches.length > 0) {
      candidates.push(...matches);
      break;
    }
  }
  return [...new Set(candidates)];
}

function resolveGoImport(
  specifier: string,
  modulePath: string,
  filePaths: Set<string>
): string[] {
  if (!modulePath || !specifier.startsWith(modulePath)) {
    return [];
  }

  if (
    specifier !== modulePath &&
    !specifier.startsWith(`${modulePath}/`)
  ) {
    return [];
  }

  const relativePath = specifier
    .slice(modulePath.length)
    .replace(/^\/+/, "");

  const directory = normalizePath(relativePath);

  return [...filePaths].filter(
    (filePath) =>
      filePath.endsWith(".go") &&
      getDirectory(filePath) === directory
  );
}

function resolveRustImport(
  importer: string,
  specifier: string,
  filePaths: Set<string>
): string[] {
  const normalizedImporter = normalizePath(importer);
  const importerDirectory = getDirectory(normalizedImporter).split("/").filter(Boolean);
  const fileName = normalizedImporter.split("/").pop() ?? "";
  const fileStem = fileName.replace(/\.rs$/i, "");
  const srcIndex = importerDirectory.lastIndexOf("src");
  const crateRoot = srcIndex >= 0 ? importerDirectory.slice(0, srcIndex + 1) : importerDirectory;
  const currentModulePath =
    fileName === "mod.rs" || fileStem === "main" || fileStem === "lib"
      ? importerDirectory
      : [...importerDirectory, fileStem];

  let modulePath: string[];
  if (specifier.startsWith("crate::")) {
    modulePath = [...crateRoot, ...specifier.slice("crate::".length).split("::")];
  } else if (specifier.startsWith("self::")) {
    modulePath = [...currentModulePath, ...specifier.slice("self::".length).split("::")];
  } else if (specifier.startsWith("super::")) {
    modulePath = [...currentModulePath.slice(0, -1), ...specifier.slice("super::".length).split("::")];
  } else if (specifier.startsWith("mod:")) {
    modulePath = [...currentModulePath, specifier.slice(4)];
  } else {
    return [];
  }

  const cleanParts = modulePath.filter(Boolean);
  for (let length = cleanParts.length; length > 0; length--) {
    const resolvedModule = normalizePath(cleanParts.slice(0, length).join("/"));
    const matches = [`${resolvedModule}.rs`, `${resolvedModule}/mod.rs`].filter((candidate) => filePaths.has(candidate));
    if (matches.length > 0) return matches;
  }
  return [];
}

function getGoModulePath(files: SourceFileInput[]): string {
  const goMod = files.find(
    (file) => file.path.toLowerCase() === "go.mod"
  );

  if (!goMod) return "";

  const match = goMod.content.match(/^\s*module\s+([^\s]+)/m);

  return match?.[1]?.trim() ?? "";
}

function resolvePolyglotImport(
  file: AnalyzedFile,
  specifier: string,
  filePaths: Set<string>,
  goModulePath: string
): string[] {
  switch (file.language) {
    case "python":
      return resolvePythonImport(file.path, specifier, filePaths);

    case "java":
      return resolveJavaImport(specifier, filePaths);

    case "go":
      return resolveGoImport(specifier, goModulePath, filePaths);

    case "rust":
  return resolveRustImport(
    file.path,
    specifier,
    filePaths
  );

    default:
      return [];
  }
}
function isFunctionScope(node: ts.Node): boolean {
  return (
    ts.isFunctionDeclaration(node) ||
    ts.isMethodDeclaration(node) ||
    ts.isConstructorDeclaration(node) ||
    ts.isGetAccessorDeclaration(node) ||
    ts.isSetAccessorDeclaration(node) ||
    ts.isArrowFunction(node) ||
    ts.isFunctionExpression(node)
  );
}

function calculateScopeComplexity(scope: ts.Node): number {
  let complexity = 1;

  function visit(node: ts.Node) {
    if (node !== scope && isFunctionScope(node)) return;

    if (
      ts.isIfStatement(node) ||
      ts.isForStatement(node) ||
      ts.isForInStatement(node) ||
      ts.isForOfStatement(node) ||
      ts.isWhileStatement(node) ||
      ts.isDoStatement(node) ||
      ts.isCatchClause(node) ||
      ts.isConditionalExpression(node)
    ) {
      complexity++;
    }

    if (
      ts.isCaseClause(node) &&
      node.expression.kind !== ts.SyntaxKind.DefaultKeyword
    ) {
      complexity++;
    }

    if (ts.isBinaryExpression(node)) {
      const operator = node.operatorToken.kind;
      if (
        operator === ts.SyntaxKind.AmpersandAmpersandToken ||
        operator === ts.SyntaxKind.BarBarToken ||
        operator === ts.SyntaxKind.QuestionQuestionToken
      ) {
        complexity++;
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(scope);
  return complexity;
}

function calculateComplexity(source: ts.SourceFile): number {
  let maximum = calculateScopeComplexity(source);
  function visit(node: ts.Node) {
    if (isFunctionScope(node)) {
      maximum = Math.max(maximum, calculateScopeComplexity(node));
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return maximum;
}


function getEntryPoints(files: SourceFileInput[]): string[] {
  return files
    .filter((file) => {
      const path = file.path.toLowerCase();
      const fileName = path.split("/").pop() ?? path;

      // JavaScript / TypeScript
      if (/\.(tsx?|jsx?)$/.test(path)) {
        if (
          /(?:^|\/)app\/.*\/?(page|layout|route|loading|error|not-found|template|default|global-error)\.(tsx?|jsx?)$/.test(
            path
          )
        ) {
          return true;
        }

        if (
          /(?:^|\/)pages\/.+\.(tsx?|jsx?)$/.test(path) &&
          !/(?:^|\/)pages\/(?:_app|_document)\.(tsx?|jsx?)$/.test(
            path
          )
        ) {
          return true;
        }

        if (
          /(?:^|\/)(index|main|server|client)\.(tsx?|jsx?)$/.test(
            path
          )
        ) {
          return true;
        }

        return /(?:^|\/)(middleware|instrumentation|proxy)\.(ts|js)$/.test(
          path
        );
      }

      // Python
      if (path.endsWith(".py")) {
        const knownEntryFiles = [
          "main.py",
          "app.py",
          "manage.py",
          "wsgi.py",
          "asgi.py",
          "cli.py",
          "__main__.py",
        ];

        if (knownEntryFiles.includes(fileName)) {
          return true;
        }

        return /if\s+__name__\s*==\s*["']__main__["']/.test(
          file.content
        );
      }

      // Java
      if (path.endsWith(".java")) {
        return /\bpublic\s+static\s+void\s+main\s*\(/.test(
          file.content
        );
      }

      // Go
      if (path.endsWith(".go")) {
        const hasMainPackage =
          /^\s*package\s+main\b/m.test(file.content);

        const hasMainFunction =
          /^\s*func\s+main\s*\(/m.test(file.content);

        return hasMainPackage && hasMainFunction;
      }

      // Rust
if (path.endsWith(".rs")) {
  const isCargoEntry =
    /(^|\/)(main|lib)\.rs$/.test(path);

  const hasMainFunction =
    /\bfn\s+main\s*\(/.test(file.content);

  return isCargoEntry || hasMainFunction;
}
      return false;
    })
    .map((file) => file.path);
}



function findUnusedFiles(
  files: SourceFileInput[],
  edges: {
    source: string;
    target: string;
    specifier: string;
  }[]
): string[] {
  const entryPoints = getEntryPoints(files);

  if (entryPoints.length === 0) {
    return [];
  }

  const getLanguage = (filePath: string): string => {
    const extension = filePath
      .split(".")
      .pop()
      ?.toLowerCase();

    switch (extension) {
      case "js":
        return "javascript";
      case "jsx":
        return "jsx";
      case "ts":
        return "typescript";
      case "tsx":
        return "tsx";
      case "py":
        return "python";
      case "java":
        return "java";
      case "go":
        return "go";
      case "rs":
        return "rust";
      default:
        return "unknown";
    }
  };

  const activeLanguages = new Set(
    entryPoints.map(getLanguage)
  );

  const adjacency = new Map<string, string[]>();

  for (const file of files) {
    adjacency.set(file.path, []);
  }

  for (const edge of edges) {
    adjacency.get(edge.source)?.push(edge.target);
  }

  const reachable = new Set<string>();
  const queue = [...entryPoints];

  while (queue.length > 0) {
    const current = queue.shift()!;

    if (reachable.has(current)) continue;

    reachable.add(current);

    for (const dependency of adjacency.get(current) ?? []) {
      if (!reachable.has(dependency)) {
        queue.push(dependency);
      }
    }
  }

  return files
    .filter((file) => {
      const filePath = file.path;
      const language = getLanguage(filePath);

      if (!activeLanguages.has(language)) {
        return false;
      }

      if (reachable.has(filePath)) {
        return false;
      }

      if (/\.d\.ts$/i.test(filePath)) {
        return false;
      }

      if (
        /(^|\/)(next|vite|vitest|jest|eslint|postcss|tailwind|prettier|babel|webpack|tsconfig|postcss)\.config\./i.test(
          filePath
        )
      ) {
        return false;
      }

      return true;
    })
    .map((file) => file.path);
}


export async function analyzeRepository(
  files: SourceFileInput[],
  tsconfigContent: string | null = null
) {
  const normalizedFiles = files.map((file) => ({
    ...file,
    path: normalizePath(file.path),
  }));

  const jsTsFiles = normalizedFiles.filter((file) =>
    /\.(js|jsx|ts|tsx)$/i.test(file.path)
  );

const polyglotFiles = normalizedFiles.filter((file) =>
  /\.(py|java|go|rs)$/i.test(file.path)
);

  const filePaths = new Set(
    normalizedFiles.map((file) => file.path)
  );

  const { baseUrl, mappings } = getPathMappings(tsconfigContent);
  const goModulePath = getGoModulePath(normalizedFiles);

  // JavaScript ve TypeScript analizi
  const tsAnalyzedFiles: AnalyzedFile[] = jsTsFiles.map(
    (file) => {
      const source = ts.createSourceFile(
        file.path,
        file.content,
        ts.ScriptTarget.Latest,
        true
      );

      const lowerPath = file.path.toLowerCase();

      let language: AnalyzedFile["language"] = "typescript";

      if (lowerPath.endsWith(".tsx")) {
        language = "tsx";
      } else if (lowerPath.endsWith(".jsx")) {
        language = "jsx";
      } else if (lowerPath.endsWith(".js")) {
        language = "javascript";
      }

      const imports: string[] = [];
      const components: string[] = [];

      let stateHooks = 0;
      let jsxElements = 0;
      let functions = 0;
      let classes = 0;

      function visit(node: ts.Node) {
        if (
          ts.isImportDeclaration(node) ||
          ts.isExportDeclaration(node)
        ) {
          const moduleName = node.moduleSpecifier;

          if (
            moduleName &&
            ts.isStringLiteral(moduleName)
          ) {
            imports.push(moduleName.text);
          }
        }

        // Dynamic import() ve require("...")
        if (ts.isCallExpression(node)) {
          const firstArgument = node.arguments[0];

          if (
            firstArgument &&
            ts.isStringLiteral(firstArgument)
          ) {
            if (
              node.expression.kind ===
              ts.SyntaxKind.ImportKeyword
            ) {
              imports.push(firstArgument.text);
            }

            if (
              ts.isIdentifier(node.expression) &&
              node.expression.text === "require"
            ) {
              imports.push(firstArgument.text);
            }
          }
        }

        if (
          ts.isCallExpression(node) &&
          ts.isIdentifier(node.expression) &&
          ["useState", "useReducer"].includes(
            node.expression.text
          )
        ) {
          stateHooks++;
        }

        if (
          ts.isFunctionDeclaration(node) ||
          ts.isArrowFunction(node) ||
          ts.isFunctionExpression(node)
        ) {
          functions++;
        }

        if (ts.isClassDeclaration(node)) {
          classes++;
        }

        if (
          ts.isJsxElement(node) ||
          ts.isJsxSelfClosingElement(node)
        ) {
          jsxElements++;
        }

        if (
          ts.isFunctionDeclaration(node) &&
          node.name &&
          /^[A-Z]/.test(node.name.text) &&
          containsJSX(node)
        ) {
          components.push(node.name.text);
        }

        if (
          ts.isVariableDeclaration(node) &&
          ts.isIdentifier(node.name) &&
          /^[A-Z]/.test(node.name.text) &&
          node.initializer &&
          (
            ts.isArrowFunction(node.initializer) ||
            ts.isFunctionExpression(node.initializer)
          ) &&
          containsJSX(node.initializer)
        ) {
          components.push(node.name.text);
        }

        ts.forEachChild(node, visit);
      }

      visit(source);

      const parseDiagnostics = (
        source as ts.SourceFile & {
          parseDiagnostics: readonly ts.Diagnostic[];
        }
      ).parseDiagnostics;

      const parseErrors = parseDiagnostics.map(
        (diagnostic) => {
          const message = ts.flattenDiagnosticMessageText(
            diagnostic.messageText,
            "\n"
          );

          const position =
            diagnostic.start !== undefined
              ? source.getLineAndCharacterOfPosition(
                  diagnostic.start
                )
              : null;

          return {
            message,
            line: position ? position.line + 1 : null,
            column: position ? position.character + 1 : null,
          };
        }
      );

      return {
        path: file.path,
        language,
        lines: file.content.split("\n").length,
        imports,
        components,
        stateHooks,
        jsxElements,
        functions,
        classes,
        complexity: calculateComplexity(source),
        parseErrors,
        hasErrors: parseErrors.length > 0,
      };
    }
  );

  // Python, Java ve Go analizi
  const polyglotAnalyzedFiles =
    await analyzePolyglotFiles(polyglotFiles);

  const analyzedFiles: AnalyzedFile[] = [
    ...tsAnalyzedFiles,
    ...polyglotAnalyzedFiles,
  ];

  const allImports = analyzedFiles.flatMap((file) =>
    file.imports.map((dependency) => ({
      file: file.path,
      dependency,
    }))
  );

  const allComponents = analyzedFiles.flatMap((file) =>
    file.components.map((name) => ({
      name,
      file: file.path,
    }))
  );

  const dependencyEdges: {
    source: string;
    target: string;
    specifier: string;
  }[] = [];

  const unresolvedImports: {
    file: string;
    dependency: string;
  }[] = [];

  const externalDependencies = new Set<string>();

for (const file of analyzedFiles) {
  for (const specifier of file.imports) {
const isPolyglot =
  file.language === "python" ||
  file.language === "java" ||
  file.language === "go" ||
  file.language === "rust";

    if (isPolyglot) {
      const resolvedPaths = resolvePolyglotImport(
        file,
        specifier,
        filePaths,
        goModulePath
      ).filter((path: string) => path !== file.path);

      if (resolvedPaths.length > 0) {
        for (const target of resolvedPaths) {
          dependencyEdges.push({
            source: file.path,
            target,
            specifier,
          });
        }
      } else {
        externalDependencies.add(specifier);
      }

      continue;
    }

    const isRelative = specifier.startsWith(".");

    const matchesAlias = mappings.some(
      (mapping) =>
        matchPathPattern(mapping.pattern, specifier) !== null
    );

    const isLocalAlias =
      !isRelative &&
      (matchesAlias || specifier.startsWith("@/"));

    if (isRelative || isLocalAlias) {
      const resolvedPath = resolveImport(
        file.path,
        specifier,
        filePaths,
        baseUrl,
        mappings
      );

      if (resolvedPath) {
        dependencyEdges.push({
          source: file.path,
          target: resolvedPath,
          specifier,
        });
      } else {
        unresolvedImports.push({
          file: file.path,
          dependency: specifier,
        });
      }
    } else {
      externalDependencies.add(specifier);
    }
  }
}

  const dependencyGraph = {
    nodes: analyzedFiles.map((file) => ({
      id: file.path,
      label: file.path.split("/").pop() || file.path,
      path: file.path,
      lines: file.lines,
    })),
    edges: dependencyEdges.map((edge, index) => ({
      id: `edge-${index}`,
      source: edge.source,
      target: edge.target,
      specifier: edge.specifier,
    })),
  };

  const adjacency = new Map<string, string[]>();

  for (const file of analyzedFiles) {
    adjacency.set(file.path, []);
  }

  for (const edge of dependencyEdges) {
    adjacency.get(edge.source)?.push(edge.target);
  }

  const visited = new Set<string>();
  const active = new Set<string>();
  const stack: string[] = [];

  const circularDependencies: string[][] = [];
  const cycleKeys = new Set<string>();

  function detectCycles(file: string) {
    if (active.has(file)) {
      const startIndex = stack.indexOf(file);

      if (startIndex !== -1) {
        const cycle = stack.slice(startIndex);
        const key = [...cycle].sort().join("|");

        if (!cycleKeys.has(key)) {
          cycleKeys.add(key);
          circularDependencies.push([...cycle, file]);
        }
      }

      return;
    }

    if (visited.has(file)) return;

    visited.add(file);
    active.add(file);
    stack.push(file);

    for (const dependency of adjacency.get(file) ?? []) {
      detectCycles(dependency);
    }

    stack.pop();
    active.delete(file);
  }

  for (const file of analyzedFiles) {
    detectCycles(file.path);
  }

  const largeFiles = analyzedFiles
    .filter((file) => file.lines >= LARGE_FILE_THRESHOLD)
    .sort((a, b) => b.lines - a.lines);

  const highComplexityFiles = analyzedFiles
    .filter(
      (file) => file.complexity >= HIGH_COMPLEXITY_THRESHOLD
    )
    .sort((a, b) => b.complexity - a.complexity);

  // Kullanılmayan dosya kontrolünü JS/TS dosyalarıyla sınırla.
const analyzedPaths = new Set(
  analyzedFiles.map((file) => file.path)
);

const unusedFiles = findUnusedFiles(
  normalizedFiles.filter((file) =>
    analyzedPaths.has(file.path)
  ),
  dependencyEdges
);

  const syntaxErrors = analyzedFiles
    .filter((file) => file.hasErrors)
    .map((file) => ({
      path: file.path,
      errors: file.parseErrors,
    }));

  return {
    summary: {
      totalFiles: analyzedFiles.length,
      totalLines: analyzedFiles.reduce(
        (sum, file) => sum + file.lines,
        0
      ),
      totalImports: allImports.length,
      totalComponents: allComponents.length,
      filesWithErrors: syntaxErrors.length,
      totalDependencies: dependencyEdges.length,
      externalDependencies: externalDependencies.size,
      unresolvedImports: unresolvedImports.length,
      circularDependencies: circularDependencies.length,
    },
    files: analyzedFiles,
    imports: allImports,
    components: allComponents,
    dependencyGraph,
    unresolvedImports,
    externalDependencies: [...externalDependencies],
    circularDependencies,
    codeHealth: {
      thresholds: {
        largeFile: LARGE_FILE_THRESHOLD,
        highComplexity: HIGH_COMPLEXITY_THRESHOLD,
      },
      largeFiles,
      highComplexityFiles,
      unusedFiles,
      syntaxErrors,
    },
  };
}

function containsJSX(node: ts.Node): boolean {
  let found = false;

  function visit(child: ts.Node) {
    if (
      ts.isJsxElement(child) ||
      ts.isJsxSelfClosingElement(child)
    ) {
      found = true;
      return;
    }

    if (!found) {
      ts.forEachChild(child, visit);
    }
  }

  visit(node);
  return found;
}
