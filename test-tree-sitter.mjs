
import { Parser, Language } from "web-tree-sitter";
import { getWasmPath } from "tree-sitter-wasm";

const samples = {
  python: `
class User:
    def greet(self):
        print("Hello")

def main():
    user = User()
    user.greet()
`,
  java: `
class Main {
    public static void greet() {
        System.out.println("Hello");
    }

    public static void main(String[] args) {
        greet();
    }
}
`,
  go: `
package main

import "fmt"

func greet() {
    fmt.Println("Hello")
}

func main() {
    greet()
}
`,
};

async function analyze(name, source) {
  const wasmPath = getWasmPath(name);
  const language = await Language.load(wasmPath);
  const parser = new Parser();

  try {
    parser.setLanguage(language);

    const tree = parser.parse(source);

    console.log(`\n--- ${name.toUpperCase()} ---`);
    console.log("WASM:", wasmPath);
    console.log("ROOT:", tree.rootNode.type);
    console.log("TREE:", tree.rootNode.toString());

    return {
      language: name,
      root: tree.rootNode.type,
    };
  } finally {
    parser.delete();
  }
}

async function main() {
  await Parser.init();

  const results = await Promise.all(
    Object.entries(samples).map(([name, source]) =>
      analyze(name, source)
    )
  );

  console.log("\nFINAL RESULTS:", results);
}

main().catch(console.error);
