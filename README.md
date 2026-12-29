<p align="center">
  <img src="https://raw.githubusercontent.com/selimstone/repolens/readme-assets/screenshots/repolens-dashboard.png" alt="Latest screenshot captured from the live RepoLens production dashboard" width="100%" />
</p>

<p align="center"><sub>Live production interface · screenshot refreshed automatically after successful main-branch CI</sub></p>

<h1 align="center">RepoLens</h1>

<p align="center">
  <strong>See the structure behind your code.</strong><br />
  Repository intelligence for architecture, dependencies and code health.
</p>

<p align="center">
  <a href="https://repolenstwo.vercel.app">Live application</a> ·
  <a href="https://github.com/selimstone/repolens">Source code</a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16.5.3-20232a?logo=next.js" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Auth%20%26%20Postgres-3ECF8E?logo=supabase&logoColor=white" />
  <img alt="Languages" src="https://img.shields.io/badge/Languages-6-7C9FEA" />
</p>




<p align="center">
  <a href="https://github.com/sponsors/selimstone">
    <img src="https://img.shields.io/badge/Sponsor-Selim%20on%20GitHub-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Sponsor on GitHub" />
  </a>
</p>

## Overview

RepoLens connects to GitHub and turns a repository into an explorable map of its files, architecture and code quality. It helps developers understand how modules relate, where complexity is concentrated and which files may be affected by a change.

The application combines a multi-language static analyzer with interactive visualizations and a persistent workspace. GitHub OAuth is handled through Supabase Auth; repository metadata and selected-workspace state are loaded using the signed-in user's session.

## Features

- **GitHub workspace** — connect a GitHub account, browse accessible repositories and save the selected repository.
- **Global Search / Command Palette** — quickly find repositories, files and components from anywhere in the workspace. Open it with `Ctrl+K`, navigate results with the arrow keys, press `Enter` to open a result or `Escape` to close it.
- **Repository analysis** — inspect supported source files, imports, functions, classes, components, syntax errors and code-health indicators.
- **Architecture Explorer** — navigate an interactive dependency graph, search files and distinguish connected from isolated nodes.
- **File Explorer** — explore a folder-first repository tree, search paths, expand and collapse folders, open multiple files in editor tabs, switch between tabs and copy syntax-highlighted content.
- **Code Health** — review circular dependencies, potentially unused files, high-complexity files, large files, unresolved imports and parser errors.
- **Impact Analysis** — trace direct and indirect dependents to understand the potential reach of a file change.
- **Recent Activity** — review repository and GitHub events with filtering and chronological sorting.
- **Premium graphite interface** — use consistent charcoal surfaces, slate panels, accessible contrast and refined focus, hover and selected states throughout the workspace.
- **Responsive Settings** — manage account and application preferences in a modal with keyboard focus handling, background scroll control and `Escape` dismissal.
- **Persistent preferences** — keep the chosen repository and interface language across visits.
- **Responsive workspace** — use the same dashboard on desktop, tablet and mobile.

## Screenshots

The dashboard image at the top of this README is captured from the live production application. A GitHub Actions workflow verifies the production URL and refreshes the image on the `readme-assets` branch after the `main` branch CI workflow succeeds. Updating this documentation or its screenshot does not require manually starting a Vercel deployment.

## Supported languages

| Language | Source extensions | Parser |
|---|---|---|
| JavaScript | `.js`, `.jsx` | TypeScript Compiler API |
| TypeScript | `.ts`, `.tsx` | TypeScript Compiler API |
| Python | `.py` | Tree-sitter |
| Java | `.java` | Tree-sitter |
| Go | `.go` | Tree-sitter |
| Rust | `.rs` | Tree-sitter |

Repository-wide file browsing also supports common configuration, documentation, web, script and database file formats. Static analysis is limited to the source languages listed above.

## Interface languages

The user interface is available in four languages:

- English (EN)
- Türkçe (TR)
- Deutsch (DE)
- Français (FR)

The selected language is stored locally in the browser and is restored on the next visit. Dates and numeric values are formatted for the selected locale.

## Technology

| Area | Technology |
|---|---|
| Framework | Next.js 16.5.3 |
| Language | TypeScript |
| UI | React 19 |
| Styling | Tailwind CSS 4 and custom design tokens |
| Authentication | Supabase Auth with `@supabase/ssr` |
| Data | Supabase PostgreSQL |
| Repository integration | GitHub REST API and GitHub OAuth |
| JavaScript / TypeScript analysis | TypeScript Compiler API |
| Python / Java / Go / Rust analysis | Tree-sitter WASM and `web-tree-sitter` |
| Dependency graph | React Flow and Dagre |
| Code highlighting | Shiki |
| Icons | Lucide React |
| Hosting | Vercel |
| Quality checks | GitHub Actions |

## Supabase integration

Supabase provides the authentication session and stores the selected repository for each user.

The `public.selected_repositories` table contains the GitHub repository identifier and the display metadata required to restore the workspace. Row Level Security is enabled. Its read, insert, update and delete policies compare `user_id` with `(select auth.uid())`, so a signed-in user can only access their own saved selection.

The Data API grants on this table are restricted to the operations required by the authenticated application role. The `anon` role has no table access. The browser and server clients use the Supabase publishable key; the legacy anon key environment variable remains supported as a backwards-compatible fallback.

GitHub OAuth is configured as a Supabase Auth provider. The application uses the user's provider token for authorized GitHub API requests and does not place a GitHub access token in a public environment variable.

## Getting started

### Prerequisites

- Node.js 22 or newer
- npm
- A Supabase project
- A GitHub OAuth application

### Installation

```bash
git clone https://github.com/selimstone/repolens.git
cd repolens
npm ci
```

### Environment variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

For existing installations, `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also accepted as a legacy fallback. Do not commit environment files, private OAuth secrets, service-role keys or user access tokens.

### Supabase and GitHub OAuth setup

1. Create a Supabase project and copy its project URL and publishable key.
2. In Supabase Authentication, enable the GitHub provider and configure the GitHub OAuth client credentials.
3. Add the Supabase OAuth callback URL shown in the provider settings to the GitHub OAuth application's authorization callback URLs.
4. Add the local and production application URLs to the Supabase redirect URL allow-list.
5. Apply the schema migration in `supabase/migrations/` to a new Supabase database. The production project already has the selected-repository RLS hardening applied.

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Quality checks

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

GitHub Actions runs unit tests, ESLint, TypeScript checks and a production build for pushes and pull requests. A Playwright browser suite also verifies locale persistence, responsive layouts, File Explorer folder/search/tab interactions, Settings at desktop/tablet/mobile sizes, `Escape` dismissal and browser runtime errors. After a successful `main` run, a separate workflow captures the live production interface and stores the image on the `readme-assets` branch so screenshot updates do not require another Vercel deployment.

## Analysis limits

To keep analysis bounded and responsive, the GitHub analysis endpoint currently limits a run to:

- 200 source files
- 500 KB per source file
- 5 MB total downloaded source content
- 8 concurrent GitHub blob downloads, with request timeouts and bounded retries

The response reports the selected analysis coverage. Large repositories may therefore be browsable in File Explorer while only the selected source subset is included in static analysis.

## Live application

**Production:** [https://repolenstwo.vercel.app](https://repolenstwo.vercel.app)

**Repository:** [https://github.com/selimstone/repolens](https://github.com/selimstone/repolens)

## Security notes

- Use the Supabase publishable key in client-side configuration; never expose a service-role or secret key through a `NEXT_PUBLIC_` variable.
- Keep GitHub OAuth client secrets in Supabase provider configuration or server-side secret storage.
- Keep repository access behind the authenticated user's GitHub provider token.
- Keep RLS enabled on exposed tables and review policy changes before applying database migrations.
- Do not commit `.env.local` or any credentials to source control.

---

<p align="center">
  Built for developers who want to understand their code, not just browse it.
</p>