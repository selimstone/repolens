
import { Parser, Language } from "web-tree-sitter";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type PolyglotFileInput = {
  path: string;
  content: string;
};

type SupportedLanguage = "python" | "java" | "go" | "rust";

type SyntaxNode = {
  type: string;
  text: string;
  childCount: number;
  startPosition: {
    row: number;
    column: number;
  };
  child(index: number): SyntaxNode | null;
  isError?: (() => boolean) | boolean;
  isMissing?: (() => boolean) | boolean;
};
type SyntaxError = {
  message: string;
  line: number;
  column: number;
};

const LANGUAGE_EXTENSIONS: Record<string, SupportedLanguage> = {
  ".py": "python",
  ".java": "java",
  ".go": "go",
  ".rs": "rust",
};

const COMPLEXITY_TYPES = new Set([
  "if_statement",
  "elif_clause",
  "for_statement",
  "while_statement",
  "catch_clause",
  "conditional_expression",
  "ternary_expression",
  "case_clause",
  "expression_case",
  "type_case",
  "switch_statement",
  "select_statement",
  "do_statement",
  "enhanced_for_statement",
  "if_expression",
  "for_expression",
  "while_expression",
  "loop_expression",
  "match_arm",
]);

let initialization: Promise<void> | null = null;

const languageCache = new Map<
  SupportedLanguage,
  Promise<Language>
>();

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (true) {
        const index = nextIndex++;
        if (index >= items.length) return;
        results[index] = await mapper(items[index]);
      }
    })
  );
  return results;
}

function getExtension(filePath: string): string {
  const fileName = filePath.split(/[\\/]/).pop() ?? filePath;
  const dotIndex = fileName.lastIndexOf(".");

  if (dotIndex === -1) {
    return "";
  }

  return fileName.slice(dotIndex).toLowerCase();
}

function getNodeFlag(
  flag: (() => boolean) | boolean | undefined
): boolean {
  try {
    return typeof flag === "function"
      ? flag()
      : flag === true;
  } catch {
    return false;
  }
}
/**
 * Load grammar files directly from node_modules.
 * This avoids Turbopack rewriting getWasmPath() to
 * the wrong WASM asset.
 */
async function getParserLanguage(
  name: SupportedLanguage
): Promise<Language> {
  if (!initialization) {
    initialization = Parser.init();
  }

  await initialization;

  let languagePromise = languageCache.get(name);

  if (!languagePromise) {
    const loadPromise = (async () => {
      const wasmPath = path.join(
        process.cwd(),
        "node_modules",
        "tree-sitter-wasm",
        "out",
        name,
        `tree-sitter-${name}.wasm`
      );

      const wasmBuffer = await readFile(wasmPath);

      const language = await Language.load(
        new Uint8Array(wasmBuffer)
      );

      if (language.name && language.name !== name) {
        throw new Error(
          `Wrong grammar loaded. Expected ${name}, received ${language.name}`
        );
      }

      return language;
    })();

    languagePromise = loadPromise.catch((error) => {
      languageCache.delete(name);
      throw error;
    });
    languageCache.set(name, languagePromise);
  }

  return languagePromise;
}

function cleanImportName(value: string): string {
  return value
    .trim()
    .replace(/^["'()]+|["'()]+$/g, "")
    .replace(/\s+as\s+[\w]+$/i, "")
    .replace(/\s+#.*$/, "")
    .trim();
}

/* -------------------------------- */
/* Python import analysis            */
/* -------------------------------- */

function extractPythonImports(
  content: string,
  imports: Set<string>
) {
  const fromImport = content.match(
    /^from\s+([.\w]+)\s+import\s+([\s\S]+)$/m
  );

  if (fromImport) {
    const moduleName = fromImport[1].trim();

    const importedNames = fromImport[2]
      .replace(/[()]/g, "")
      .split(",");

    imports.add(moduleName);

    for (const item of importedNames) {
      const importedName = cleanImportName(item);

      if (!importedName || importedName === "*") {
        continue;
      }

      if (/^\.+$/.test(moduleName)) {
        imports.add(`${moduleName}${importedName}`);
      } else {
        imports.add(`${moduleName}.${importedName}`);
      }
    }

    return;
  }

  const importMatch = content.match(
    /^import\s+([\s\S]+)$/m
  );

  if (importMatch) {
    for (const item of importMatch[1].split(",")) {
      const importedName = cleanImportName(item);

      if (importedName) {
        imports.add(importedName);
      }
    }
  }
}
function extractRustImports(
  content: string,
  imports: Set<string>
) {
  const statements = content.match(
    /\b(?:use|mod)\s+[^;]+;/g
  ) ?? [];

  for (const statement of statements) {
    const modMatch = statement.match(
      /^\s*mod\s+([a-zA-Z_][\w]*)\s*;/
    );

    if (modMatch) {
      imports.add(`mod:${modMatch[1]}`);
      continue;
    }

    const useMatch = statement.match(
      /^\s*use\s+(.+?)\s*;/
    );

    if (!useMatch) continue;

    const value = useMatch[1]
      .replace(/\s+as\s+\w+/g, "")
      .trim();

    // use crate::{foo, bar}
    const groupMatch = value.match(
      /^(.*)::\{([\s\S]*)\}$/
    );

    if (groupMatch) {
      const prefix = groupMatch[1];
      const members = groupMatch[2]
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      for (const member of members) {
        imports.add(`${prefix}::${member}`);
      }

      continue;
    }

    imports.add(value);
  }
}
/* -------------------------------- */
/* Import extraction                 */
/* -------------------------------- */

function extractImports(
  rootNode: SyntaxNode,
  language: SupportedLanguage
): string[] {
  const imports = new Set<string>();

  function visit(node: SyntaxNode) {
    const content = node.text.trim();

    // Python
    if (
      language === "python" &&
      (
        node.type === "import_statement" ||
        node.type === "import_from_statement"
      )
    ) {
      extractPythonImports(content, imports);
    }

    // Rust
    if (
      language === "rust" &&
      (
        node.type === "use_declaration" ||
        node.type === "mod_item"
      )
    ) {
      extractRustImports(content, imports);
    }

    // Java
    if (
      language === "java" &&
      node.type === "import_declaration"
    ) {
      const match = content.match(
        /^import\s+(?:static\s+)?([\w.*]+)\s*;/
      );

      if (match) {
        imports.add(match[1]);
      }
    }

    // Go
    if (
      language === "go" &&
      node.type === "import_spec"
    ) {
      const match = content.match(
        /(?:[\w.]+\s+)?["`]([^"`]+)["`]/
      );

      if (match) {
        imports.add(match[1]);
      }
    }

    for (let index = 0; index < node.childCount; index++) {
      const child = node.child(index);

      if (child) {
        visit(child);
      }
    }
  }

  visit(rootNode);

  return [...imports];
}

/* -------------------------------- */
/* Complexity analysis               */
/* -------------------------------- */


const FUNCTION_SCOPE_TYPES = new Set([
  "function_definition",
  "function_declaration",
  "method_declaration",
  "method_definition",
  "constructor_declaration",
  "function_item",
  "closure_expression",
  "lambda_expression",
]);

function calculateScopeComplexity(scope: SyntaxNode): number {
  let complexity = 1;
  function visit(node: SyntaxNode) {
    if (node !== scope && FUNCTION_SCOPE_TYPES.has(node.type)) return;
    if (COMPLEXITY_TYPES.has(node.type)) complexity++;
    if (node.type === "boolean_operator") complexity++;
    if (node.type === "binary_expression" || node.type === "logical_expression") {
      const logicalOperators = node.text.match(/&&|\|\||\?\?/g);
      if (logicalOperators) complexity += logicalOperators.length;
    }
    for (let index = 0; index < node.childCount; index++) {
      const child = node.child(index);
      if (child) visit(child);
    }
  }
  visit(scope);
  return complexity;
}

function calculateComplexity(rootNode: SyntaxNode): number {
  let maximum = calculateScopeComplexity(rootNode);
  function visit(node: SyntaxNode) {
    if (FUNCTION_SCOPE_TYPES.has(node.type)) {
      maximum = Math.max(maximum, calculateScopeComplexity(node));
    }
    for (let index = 0; index < node.childCount; index++) {
      const child = node.child(index);
      if (child) visit(child);
    }
  }
  visit(rootNode);
  return maximum;
}

/* -------------------------------- */
/* Syntax error detection            */
/* -------------------------------- */

function collectSyntaxErrors(
  rootNode: SyntaxNode
): SyntaxError[] {
  const errors: SyntaxError[] = [];

  function visit(node: SyntaxNode) {
    const isMissing = getNodeFlag(node.isMissing);
    const isError = getNodeFlag(node.isError);

    if (isError || isMissing) {
      errors.push({
        message: isMissing
          ? `Missing ${node.type}`
          : `Unexpected syntax near ${node.type}`,
        line: node.startPosition.row + 1,
        column: node.startPosition.column + 1,
      });
    }

    for (let index = 0; index < node.childCount; index++) {
      const child = node.child(index);

      if (child) {
        visit(child);
      }
    }
  }

  visit(rootNode);

  return errors;
}

/* -------------------------------- */
/* AST node counting                 */
/* -------------------------------- */

function countNodes(
  rootNode: SyntaxNode,
  types: string[]
): number {
  let count = 0;
  const targetTypes = new Set(types);

  function visit(node: SyntaxNode) {
    if (targetTypes.has(node.type)) {
      count++;
    }

    for (let index = 0; index < node.childCount; index++) {
      const child = node.child(index);

      if (child) {
        visit(child);
      }
    }
  }

  visit(rootNode);

  return count;
}

/* -------------------------------- */
/* Main polyglot analyzer            */
/* -------------------------------- */

export async function analyzePolyglotFiles(
  files: PolyglotFileInput[]
) {
  const supportedFiles = files.filter((file) =>
    Object.prototype.hasOwnProperty.call(
      LANGUAGE_EXTENSIONS,
      getExtension(file.path)
    )
  );

  return mapWithConcurrency(supportedFiles, 4, async (file) => {
      const languageName =
        LANGUAGE_EXTENSIONS[getExtension(file.path)];

      const language = await getParserLanguage(languageName);
      const parser = new Parser();

      try {
        parser.setLanguage(language);

        const tree = parser.parse(file.content);

        if (!tree) {
          throw new Error(
            `Could not parse ${file.path}`
          );
        }

        try {
          const rootNode = tree.rootNode as unknown as SyntaxNode;

          const parseErrors = collectSyntaxErrors(rootNode);

const functions = countNodes(rootNode, [
  "function_definition",
  "function_declaration",
  "method_declaration",
  "method_definition",
  "function_item",
]);

const classes = countNodes(rootNode, [
  "class_definition",
  "class_declaration",
  "struct_type",
  "struct_item",
  "enum_item",
  "trait_item",
]);

          const imports = extractImports(
            rootNode,
            languageName
          );

          const complexity = calculateComplexity(rootNode);

          return {
            path: file.path,
            language: languageName,
            lines: file.content.split("\n").length,
            imports,
            components: [] as string[],
            stateHooks: 0,
            jsxElements: 0,
            functions,
            classes,
            complexity,
            parseErrors,
            hasErrors: parseErrors.length > 0,
          };
        } finally {
          tree.delete();
        }
      } finally {
        parser.delete();
      }
  });
}
