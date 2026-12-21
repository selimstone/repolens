# RepoLens

**Understand your codebase. See the structure behind your code.**

RepoLens is a GitHub repository analysis platform that helps developers understand code structure, explore dependencies, identify potential code quality issues, and analyze the impact of changes.

## Features

### Architecture Explorer
- Interactive repository dependency graph.
- Visualize relationships between source files.
- Explore dependencies and navigate the codebase.

### File Explorer
- Browse the repository file tree.
- Search and inspect source files.
- Preview file contents directly in the interface.

### Code Health
- Detect circular dependencies.
- Identify unresolved imports.
- Find potentially unused files.
- Highlight large files and high-complexity files.
- Report syntax errors.

### Impact Analysis
- Analyze files affected by changes.
- Explore direct and indirect dependencies.
- Visualize dependency impact paths.
- Calculate maximum dependency depth.

### GitHub Integration
- Connect your GitHub account.
- Browse public repositories.
- Analyze repository source code.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Supabase
- GitHub API
- TypeScript Compiler API
- React Flow
- Dagre

## Supported Languages

RepoLens currently supports static analysis for:

- JavaScript (`.js`)
- JavaScript JSX (`.jsx`)
- TypeScript (`.ts`)
- TypeScript JSX (`.tsx`)

### Planned Language Support

The following languages are planned for future releases:

- Python (`.py`)
- Java (`.java`)
- Go (`.go`)

These languages are not yet supported by the analysis engine.

## Getting Started

### Prerequisites

- Node.js
- npm
- A Supabase project
- A GitHub OAuth application

### Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/repolens.git
cd repolens
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Configure your Supabase project and GitHub OAuth provider before connecting your account.

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
```

## Analysis Scope

Repository analysis is static. Repository code is never executed.

## Project Status

RepoLens is under active development.

## License

No license has been added yet.