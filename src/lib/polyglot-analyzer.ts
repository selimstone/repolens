
import { Parser, Language } from "web-tree-sitter";
import { getWasmPath } from "tree-sitter-wasm";

export type PolyglotFileInput = {
  path: string;
  content: string;
};

type SupportedLanguage = "python" | "java" | "go";

type SyntaxNode = {
  type: string;
  text: string;
  childCount: number;
  startPosition: {
    row: number;
    column: number;
  };
  child(index: number): SyntaxNode | null;
  isError: (() => boolean) | boolean;
  isMissing: (() => boolean) | boolean;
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
};

const COMPLEXITY_TYPES = new Set([
  "if_statement",
  "elif_clause",
  "for_statement",
  "while_statement",
  "catch_clause",
  "conditional_expression",
  "case_clause",
  "switch_statement",
  "select_statement",
]);

let initialization: Promise<void> | null = null;

const languageCache = new Map<
  SupportedLanguage,
  Promise<Language>
>();

async function getParserLanguage(
  name: SupportedLanguage
): Promise<Language> {
  if (!initialization) {
    initialization = Parser.init();
  }

  await initialization;

  let languagePromise = languageCache.get(name);

  if (!languagePromise) {
    languagePromise = Language.load(getWasmPath(name));
    languageCache.set(name, languagePromise);
  }

  return languagePromise;
}

function getExtension(path: string): string {
  const index = path.lastIndexOf(".");

  return index === -1
    ? ""
    : path.slice(index).toLowerCase();
}

function getNodeFlag(
  flag: (() => boolean) | boolean
): boolean {
  return typeof flag === "function" ? flag() : flag;
}

function extractImports(
  rootNode: SyntaxNode,
  language: SupportedLanguage
): string[] {
  const imports = new Set<string>();

  function visit(node: SyntaxNode) {
    const content = node.text.trim();

    if (
      language === "python" &&
      (node.type === "import_statement" ||
        node.type === "import_from_statement")
    ) {
      if (node.type === "import_from_statement") {
        const match = content.match(/^from\s+([\w.]+)/);

        if (match) {
          imports.add(match[1]);
        }
      } else {
        const match = content.match(/^import\s+(.+)/);

        if (match) {
          for (const item of match[1].split(",")) {
            const name = item.trim().split(/\s+as\s+/)[0];

            if (name) {
              imports.add(name);
            }
          }
        }
      }
    }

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

    if (
      language === "go" &&
      node.type === "import_spec"
    ) {
      const match = content.match(/"([^"]+)"/);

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

function calculateComplexity(rootNode: SyntaxNode): number {
  let complexity = 1;

  function visit(node: SyntaxNode) {
    if (COMPLEXITY_TYPES.has(node.type)) {
      complexity++;
    }

    if (
      node.type === "binary_expression" ||
      node.type === "logical_expression"
    ) {
      if (/&&|\|\||\?\?|\band\b|\bor\b/.test(node.text)) {
        complexity++;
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

  return complexity;
}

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

export async function analyzePolyglotFiles(
  files: PolyglotFileInput[]
) {
  const supportedFiles = files.filter((file) =>
    Object.prototype.hasOwnProperty.call(
      LANGUAGE_EXTENSIONS,
      getExtension(file.path)
    )
  );

  return Promise.all(
    supportedFiles.map(async (file) => {
      const languageName =
        LANGUAGE_EXTENSIONS[getExtension(file.path)];

      const language = await getParserLanguage(languageName);
      const parser = new Parser();

      try {
        parser.setLanguage(language);

        const tree = parser.parse(file.content);

        if (!tree) {
          throw new Error(`Could not parse ${file.path}`);
        }

        try {
          const rootNode = tree.rootNode as unknown as SyntaxNode;

          const parseErrors = collectSyntaxErrors(rootNode);
          const imports = extractImports(rootNode, languageName);

          const functions = countNodes(rootNode, [
            "function_definition",
            "function_declaration",
            "method_declaration",
            "method_definition",
          ]);

          const classes = countNodes(rootNode, [
            "class_definition",
            "class_declaration",
            "struct_type",
          ]);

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
            complexity: calculateComplexity(rootNode),
            parseErrors,
            hasErrors: parseErrors.length > 0,
          };
        } finally {
          tree.delete();
        }
      } finally {
        parser.delete();
      }
    })
  );
}
