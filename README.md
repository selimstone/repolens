
# RepoLens

**Understand your codebase. Visualize its architecture. Improve code quality.**

RepoLens is a GitHub repository intelligence platform that analyzes codebases and helps developers understand their project structure, dependencies, architecture, and code quality through interactive visualizations.

<p align="center">
  <a href="https://repolenstwo.vercel.app">Live Demo</a> ·
  <a href="https://github.com/selimstone/repolens">GitHub Repository</a>
</p>

## Features

### GitHub Integration
- Connect your GitHub account.
- Browse public and private repositories.
- Select repositories for analysis.
- Save selected repository information.

### File Explorer
- Browse repository files and directories.
- Open and inspect source files.
- Navigate supported programming languages.

### Architecture Explorer
- Visualize relationships between files.
- Explore project dependencies through an interactive graph.
- Identify connected and isolated files.

### Code Health Analysis
Detect potential code quality issues, including:
- Circular dependencies
- Unused files
- High-complexity files
- Large files
- Unresolved imports
- Syntax errors

### Impact Analysis
- Explore direct and indirect file dependencies.
- Understand potential changes across the codebase.
- Inspect file relationships through an interactive impact map.

## Supported Languages

| Language | Extensions |
|---|---|
| JavaScript | `.js`, `.jsx` |
| TypeScript | `.ts`, `.tsx` |
| Python | `.py` |
| Java | `.java` |
| Go | `.go` |
| Rust | `.rs` |

## Tech Stack

- **Framework:** Next.js
- **Language:** TypeScript
- **UI:** React
- **Authentication & Backend:** Supabase
- **Repository Integration:** GitHub API and OAuth
- **Code Parsing:** Tree-sitter / web-tree-sitter
- **Graph Visualization:** React Flow
- **Graph Layout:** Dagre
- **Icons:** Lucide React

## Getting Started

### Prerequisites

- Node.js
- npm
- A Supabase project
- A GitHub OAuth application

### Installation

Clone the repository:

```bash
git clone https://github.com/selimstone/repolens.git
cd repolens
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Add your Supabase project URL and publishable key. Existing deployments using `NEXT_PUBLIC_SUPABASE_ANON_KEY` remain supported for backwards compatibility.

Configure the GitHub OAuth provider in Supabase and set the appropriate OAuth callback URLs for your local and production environments.

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
```

## Live Application

**Live Demo:** https://repolenstwo.vercel.app

**Source Code:** https://github.com/selimstone/repolens

## Project Status

RepoLens is deployed and available for testing.

---

Built with a focus on code intelligence, architecture visualization, and developer experience.
