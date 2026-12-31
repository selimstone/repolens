<p align="center">
  <img src="https://raw.githubusercontent.com/selimstone/repolens/readme-assets/screenshots/repolens-dashboard.png" alt="RepoLens live dashboard" width="100%" />
</p>

<h1 align="center">RepoLens</h1>

<p align="center"><strong>See the structure of your codebase.</strong><br />Explore GitHub repositories through architecture, dependencies, and code health.</p>

<p align="center"><a href="https://repolenstwo.vercel.app">Live app</a> · <a href="https://github.com/selimstone/repolens">Source code</a></p>

<p align="center">
  <img alt="Next.js 16.5.3" src="https://img.shields.io/badge/Next.js-16.5.3-20232a?logo=next.js" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Auth%20%26%20Postgres-3ECF8E?logo=supabase&logoColor=white" />
</p>

<p align="center"><a href="https://github.com/sponsors/selimstone"><img src="https://img.shields.io/badge/Sponsor-Selim%20on%20GitHub-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Sponsor Selim on GitHub" /></a></p>

**Read this in:** [English](README.md) · [Türkçe](README.tr.md) · [Deutsch](README.de.md)

RepoLens turns a GitHub repository into a workspace for exploring files, modules, and dependencies. Static analysis helps you understand architecture graphs, code health findings, and the potential impact of file changes.

## Features

- **GitHub workspace:** Connect your GitHub account, list repositories you can access, and select one as your workspace.
- **Repository analysis:** Inspect imports, functions, classes, components, complexity, and parsing errors in source files.
- **Architecture Explorer:** Explore file dependencies in an interactive graph, search files, and identify disconnected nodes.
- **File Explorer:** Browse the repository tree, search paths, open multiple files in tabs, and view or copy syntax-highlighted code.
- **Code Health:** Review circular dependencies, unresolved imports, possibly unused files, large or complex files, and syntax errors.
- **Impact Analysis:** Trace direct and transitive dependents of a file to assess potential change impact.
- **GitHub activity:** Filter account activity and sort it by date.
- **Global search:** Search repositories, analyzed files, and components. Open with `Ctrl+K` (`⌘K` on macOS); navigate with arrow keys, select with `Enter`, and close with `Escape`.
- **Settings and language preference:** Manage account and app settings. The selected UI language preference is stored in the browser.
- **Responsive UI:** A dark workspace designed for desktop, tablet, and mobile screens.

## Architecture and data flow

```mermaid
flowchart LR
  U[Browser / React workspace] -->|Supabase session| A[Next.js Route Handlers]
  A -->|User GitHub provider token| G[GitHub REST API]
  A -->|Selected repository| S[Supabase Auth and PostgreSQL]
  G -->|Tree and source files| P[Static analysis engine]
  P -->|Graph, metrics, and findings| U
  U --> C[Architecture Explorer · File Explorer · Code Health · Impact Analysis]
```

The app uses **Next.js App Router**. `src/app/page.tsx` manages the client-side workspace and view state; components under `src/components/` provide the graph, file browser, code health, impact analysis, and GitHub connection UI.

GitHub OAuth is handled through Supabase Auth. `src/app/auth/callback/route.ts` exchanges the OAuth code for a Supabase session. GitHub API requests go through Next.js route handlers and use the user's GitHub provider token; the token is not exposed as a `NEXT_PUBLIC_` environment variable.

The analysis endpoint fetches the repository tree and source blobs within defined limits. JavaScript and TypeScript are parsed with the TypeScript Compiler API; Python, Java, Go, and Rust use Tree-sitter WASM. `src/lib/analyzer.ts` handles shared metrics and dependency resolution, while `src/lib/polyglot-analyzer.ts` parses the other languages. Results are passed to graph and findings views.

The selected repository is stored per user in `public.selected_repositories`. Source code is not stored in Supabase; analysis inputs and file contents are fetched on demand. The UI language preference is kept in the browser.

### Key directories

| Path | Responsibility |
|---|---|
| `src/app/` | App Router pages, metadata, and API route handlers |
| `src/app/api/github/` | GitHub repository, activity, tree, file, and analysis APIs |
| `src/app/auth/callback/` | Supabase OAuth callback |
| `src/components/` | Workspace and analysis views |
| `src/lib/analyzer.ts` | Shared TypeScript/JavaScript analysis |
| `src/lib/polyglot-analyzer.ts` | Tree-sitter-based multi-language analysis |
| `src/lib/supabase/` | Browser and server Supabase clients |
| `supabase/migrations/` | Database security and schema migrations |
| `tests/` | Node.js tests |
| `.github/workflows/` | CI and README screenshot workflows |

## Language support

### Static analysis

| Language | Extensions | Parser |
|---|---|---|
| JavaScript | `.js`, `.jsx` | TypeScript Compiler API |
| TypeScript | `.ts`, `.tsx` | TypeScript Compiler API |
| Python | `.py` | Tree-sitter WASM |
| Java | `.java` | Tree-sitter WASM |
| Go | `.go` | Tree-sitter WASM |
| Rust | `.rs` | Tree-sitter WASM |

Analysis extracts static imports, file/metric information, and supported language constructs. It is not a compiler or a complete semantic analysis. Dynamic loading, framework-implicit files, and some language features may not appear in the static dependency graph. An “unused” finding is a review hint, not a deletion recommendation.

### File viewing

The File Explorer can also display common configuration, documentation, web, scripting, and database files, including JSON/YAML/TOML, Markdown, CSS/HTML/SVG, shell/PowerShell, SQL, GraphQL, and project manifests. View support does not imply static-analysis support.

The UI is available in English, Turkish, German, and French. Dates and numbers are formatted for the selected UI language.

## Technology stack

| Layer | Technology |
|---|---|
| App | Next.js 16 App Router, React 19, TypeScript |
| Styling | Tailwind CSS 4 and custom design tokens |
| Auth and data | Supabase Auth, PostgreSQL, `@supabase/ssr` |
| GitHub integration | GitHub OAuth and REST API |
| JS/TS analysis | TypeScript Compiler API |
| Multi-language analysis | `web-tree-sitter`, Tree-sitter WASM grammars |
| Graph | React Flow (`@xyflow/react`) and Dagre |
| Code highlighting | Shiki |
| Icons | Lucide React |
| Deployment | Vercel |
| Automation | GitHub Actions, Node.js tests, and Playwright smoke tests |

## Local development

### Requirements

- Node.js 22 or later
- npm
- A Supabase project
- A GitHub OAuth app

### Install

```bash
git clone https://github.com/selimstone/repolens.git
cd repolens
npm ci
```

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` remains supported for older setups; use a publishable key for new setups. Never put a service-role key, GitHub OAuth client secret, or user access token in a `NEXT_PUBLIC_` variable or commit it to source control.

### Supabase and GitHub OAuth setup

1. Create a Supabase project and get its project URL and publishable key.
2. Enable the GitHub provider in Supabase Authentication and enter your GitHub OAuth app's client ID and secret.
3. Add the OAuth callback URL shown by Supabase as the authorization callback URL in your GitHub OAuth app.
4. Add `http://localhost:3000/auth/callback` and `https://repolenstwo.vercel.app/auth/callback` to the Supabase redirect URL allow-list.
5. Create the `public.selected_repositories` table. The existing migration does not create this table; skip this step if it already exists. Expected base schema:

```sql
create table public.selected_repositories (
  user_id uuid primary key references auth.users(id) on delete cascade,
  repo_id bigint not null,
  name text not null,
  full_name text not null,
  description text,
  url text not null,
  language text,
  default_branch text not null,
  is_private boolean not null default false,
  selected_at timestamptz not null default now()
);
```

6. Apply `supabase/migrations/20261225095529_harden_selected_repositories_access.sql`. It enables RLS, restricts Data API privileges, and ties CRUD policies to each user through `auth.uid()`.

The GitHub connection requests the `read:user repo` scopes. Start the development server with `npm run dev` and open `http://localhost:3000`.

### Checks

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

GitHub Actions runs tests, lint, TypeScript checks, a production build, and browser smoke tests. After a successful `main` CI run, a separate workflow refreshes the production UI screenshot in the `readme-assets` branch.

## API routes

| Method and path | Purpose |
|---|---|
| `GET /api/github/repos` | Lists GitHub repositories accessible to the user |
| `GET /api/github/activity?locale=en` | Fetches GitHub activity and formats descriptions for the requested UI language |
| `GET /api/github/tree?owner=...&repo=...&branch=...` | Returns the tree of supported source files |
| `POST /api/github/analyze` | Analyzes a branch; JSON body accepts `owner`, `repo`, and optional `branch` |
| `GET /api/github/file?...` | Fetches a file after validating its tree/path/blob match and enforcing size limits |
| `GET /auth/callback?code=...` | Exchanges an OAuth code for a Supabase session |

GitHub proxy routes require a session and GitHub access token. API routes call a fixed GitHub host; repository, branch, and file inputs are validated.

## Analysis limits

To limit GitHub API usage and server memory:

- Repository listing fetches at most 10 pages (1,000 repositories).
- The tree endpoint rejects trees with more than 20,000 entries or trees truncated by GitHub.
- Each analysis processes at most 200 source files.
- A source file is limited to 500 KiB; total downloaded analysis content is limited to 5 MiB.
- Blob downloads use at most 8 concurrent workers, timeouts, and limited retries.
- File Explorer limits an individual file to 500 KiB and enforces the blob response limit while streaming.

Larger repositories can be browsed more broadly in File Explorer, while static analysis processes a selected source set and reports coverage. Configuration and documentation files outside the analysis set do not count toward analysis limits.

## Security and data use

- GitHub API access is limited to the signed-in user's GitHub permissions.
- The GitHub token is not a public environment variable. Keep the OAuth client secret and Supabase service-role key server-side.
- RLS must be enabled on `selected_repositories`, and each row's `user_id` must match the signed-in user.
- The file endpoint matches the requested path and blob SHA against the analyzed repository tree and limits file/response sizes.
- Do not commit `.env.local`, OAuth secrets, service-role keys, or user tokens.

## Links

- Live app: [repolenstwo.vercel.app](https://repolenstwo.vercel.app)
- Source code: [github.com/selimstone/repolens](https://github.com/selimstone/repolens)

---
<p align="center"><sub>Not just browse your code. Understand it.</sub></p>
