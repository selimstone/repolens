<p align="center">
  <img src="https://raw.githubusercontent.com/selimstone/repolens/readme-assets/screenshots/repolens-dashboard.png" alt="RepoLens-Dashboard" width="100%" />
</p>

<h1 align="center">RepoLens</h1>

<p align="center"><strong>Verstehen Sie die Struktur Ihrer Codebasis.</strong><br />Erkunden Sie GitHub-Repositories nach Architektur, Abhängigkeiten und Codequalität.</p>

<p align="center"><a href="https://repolenstwo.vercel.app">Live-Anwendung</a> · <a href="https://github.com/selimstone/repolens">Quellcode</a></p>

> [English](README.md) · [Türkçe](README.tr.md) · **Deutsch**

RepoLens macht aus einem GitHub-Repository einen Arbeitsbereich, in dem Dateien, Module und Abhängigkeiten erkundet werden können. Die statische Analyse hilft dabei, Architekturdiagramme, Hinweise zur Codequalität und mögliche Auswirkungen von Dateiänderungen zu verstehen.

## Funktionen

- **GitHub-Arbeitsbereich:** GitHub-Konto verbinden, zugängliche Repositories auflisten und eines auswählen.
- **Repository-Analyse:** Importbeziehungen, Funktionen, Klassen, Komponenten, Komplexität und Parsing-Fehler untersuchen.
- **Architecture Explorer:** Dateiabhängigkeiten im interaktiven Diagramm erkunden, Dateien suchen und isolierte Knoten erkennen.
- **File Explorer:** Verzeichnisbaum durchsuchen, Dateien in Tabs öffnen sowie hervorgehobenen Code anzeigen und kopieren.
- **Code Health:** Zirkuläre Abhängigkeiten, nicht auflösbare Imports, möglicherweise ungenutzte Dateien, große/komplexe Dateien und Syntaxfehler untersuchen.
- **Impact Analysis:** Direkte und indirekte Abhängigkeiten einer Datei verfolgen, um mögliche Änderungsfolgen einzuschätzen.
- GitHub-Aktivitäten filtern und chronologisch sortieren.
- **Globale Suche:** Repositories, analysierte Dateien und Komponenten durchsuchen. Mit `Ctrl+K` (macOS: `⌘K`) öffnen; Pfeiltasten, `Enter` und `Escape` verwenden.
- Konto- und Anwendungseinstellungen sowie eine im Browser gespeicherte Sprachpräferenz.
- Dunkler Arbeitsbereich für Desktop, Tablet und Mobilgeräte.

## Architektur und Datenfluss

```mermaid
flowchart LR
  U[Browser / React-Arbeitsbereich] -->|Supabase-Sitzung| A[Next.js Route Handlers]
  A -->|GitHub-Token des Benutzers| G[GitHub REST API]
  A -->|Ausgewähltes Repository| S[Supabase Auth und PostgreSQL]
  G -->|Baum und Quelldateien| P[Statische Analyse]
  P -->|Diagramm, Kennzahlen und Befunde| U
```

Die Anwendung basiert auf **Next.js App Router**. `src/app/page.tsx` verwaltet den clientseitigen Hauptarbeitsbereich und dessen Ansichten; `src/components/` enthält die UI-Bausteine. GitHub OAuth läuft über Supabase Auth. `src/app/auth/callback/route.ts` tauscht den OAuth-Code gegen eine Supabase-Sitzung. GitHub-API-Aufrufe laufen über Next.js Route Handler und verwenden das GitHub-Provider-Token des Benutzers. Das Token wird nicht als `NEXT_PUBLIC_`-Variable gespeichert.

Der Analyse-Endpunkt lädt den Repository-Baum und Quelldateien innerhalb festgelegter Grenzen. JavaScript und TypeScript werden mit der TypeScript Compiler API geparst; Python, Java, Go und Rust mit Tree-sitter WASM. `src/lib/analyzer.ts` übernimmt gemeinsame Kennzahlen und die Abhängigkeitsauflösung, `src/lib/polyglot-analyzer.ts` das Parsing der weiteren Sprachen. Die Ergebnisse fließen in Diagramm- und Befundansichten.

Das ausgewählte Repository wird pro Benutzer in `public.selected_repositories` gespeichert. Quellcode wird nicht in Supabase abgelegt, sondern während der Anfragen geladen. Die UI-Sprachpräferenz bleibt im Browser.

### Wichtige Verzeichnisse

| Pfad | Aufgabe |
|---|---|
| `src/app/` | App-Router-Seiten, Metadaten und API-Route-Handler |
| `src/app/api/github/` | GitHub-APIs für Repositories, Aktivitäten, Bäume, Dateien und Analyse |
| `src/app/auth/callback/` | Supabase-OAuth-Callback |
| `src/components/` | Arbeitsbereichs- und Analyseansichten |
| `src/lib/analyzer.ts` | Gemeinsame Analyse für TypeScript/JavaScript |
| `src/lib/polyglot-analyzer.ts` | Mehrsprachige Tree-sitter-Analyse |
| `src/lib/supabase/` | Supabase-Clients für Browser und Server |
| `supabase/migrations/` | Datenbanksicherheits- und Schema-Migrationen |
| `tests/` | Node.js-Tests |
| `.github/workflows/` | CI- und README-Screenshot-Workflows |

## Sprachunterstützung

### Statische Analyse

| Sprache | Endungen | Parser |
|---|---|---|
| JavaScript | `.js`, `.jsx` | TypeScript Compiler API |
| TypeScript | `.ts`, `.tsx` | TypeScript Compiler API |
| Python | `.py` | Tree-sitter WASM |
| Java | `.java` | Tree-sitter WASM |
| Go | `.go` | Tree-sitter WASM |
| Rust | `.rs` | Tree-sitter WASM |

Die Analyse ermittelt statische Imports, Datei-/Metrikdaten und unterstützte Sprachstrukturen. Sie ist weder ein Compiler noch eine vollständige semantische Analyse. Dynamisches Laden, implizit von Frameworks verwendete Dateien und manche Sprachfunktionen erscheinen möglicherweise nicht im Abhängigkeitsgraphen. Ein „unused“-Hinweis ist daher ein Prüfhinweis, keine Löschaufforderung.

### Dateianzeige

Der File Explorer kann zudem gängige Konfigurations-, Dokumentations-, Web-, Skript- und Datenbankdateien anzeigen, darunter JSON/YAML/TOML, Markdown, CSS/HTML/SVG, Shell/PowerShell, SQL, GraphQL und Projekt-Manifeste. Anzeigbarkeit bedeutet nicht, dass die Datei statisch analysiert wird.

UI-Sprachen: English, Türkçe, Deutsch und Français. Datums- und Zahlenformate richten sich nach der ausgewählten Sprache.

## Technologie-Stack

| Bereich | Technologie |
|---|---|
| Anwendung | Next.js 16 App Router, React 19, TypeScript |
| Styling | Tailwind CSS 4 und benutzerdefinierte Design-Tokens |
| Authentifizierung/Daten | Supabase Auth, PostgreSQL, `@supabase/ssr` |
| GitHub-Integration | GitHub OAuth und REST API |
| JS/TS-Analyse | TypeScript Compiler API |
| Mehrsprachige Analyse | `web-tree-sitter`, Tree-sitter-WASM-Grammatiken |
| Diagramm | React Flow (`@xyflow/react`) und Dagre |
| Syntaxhervorhebung | Shiki |
| Symbole | Lucide React |
| Deployment/Automatisierung | Vercel, GitHub Actions, Node.js-Tests, Playwright-Smoke-Tests |

## Lokale Entwicklung

### Voraussetzungen und Installation

Erforderlich sind Node.js 22+, npm, ein Supabase-Projekt und eine GitHub-OAuth-Anwendung.

```bash
git clone https://github.com/selimstone/repolens.git
cd repolens
npm ci
```

Legen Sie im Projektstamm `.env.local` an:

```env
NEXT_PUBLIC_SUPABASE_URL=https://PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` wird für ältere Installationen weiter unterstützt; bei neuen Setups wird ein Publishable Key empfohlen. Service-Role-Key, GitHub-OAuth-Client-Secret und Benutzer-Token dürfen weder in `NEXT_PUBLIC_`-Variablen noch in die Versionsverwaltung gelangen.

### Supabase und GitHub OAuth

1. Supabase-Projekt erstellen und Projekt-URL sowie Publishable Key abrufen.
2. In Supabase Authentication den GitHub-Provider aktivieren und OAuth-Client-ID/-Secret eintragen.
3. Die von Supabase angezeigte OAuth-Callback-URL als Authorization Callback URL in der GitHub-OAuth-Anwendung eintragen.
4. Zur Supabase-Redirect-Allowlist `http://localhost:3000/auth/callback` und `https://repolenstwo.vercel.app/auth/callback` hinzufügen.
5. Die Tabelle `public.selected_repositories` anlegen. Die vorhandene Migration erstellt die Tabelle nicht; falls sie schon existiert, diesen Schritt überspringen. Erwartete Grundstruktur:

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

6. `supabase/migrations/20261225095529_harden_selected_repositories_access.sql` anwenden. Die Migration aktiviert RLS, beschränkt Data-API-Berechtigungen und bindet CRUD-Richtlinien über `auth.uid()` an den jeweiligen Benutzer.

Die GitHub-Verbindung benötigt die Scopes `read:user repo`. Starten Sie den Entwicklungsserver mit `npm run dev` und öffnen Sie `http://localhost:3000`.

### Prüfungen

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

GitHub Actions führt Tests, Linting, TypeScript-Prüfung, Production-Build und Browser-Smoke-Tests aus. Nach erfolgreicher CI auf `main` aktualisiert ein separater Workflow den Produktions-Screenshot im Branch `readme-assets`.

## API-Routen

| Methode/Pfad | Zweck |
|---|---|
| `GET /api/github/repos` | Für den Benutzer zugängliche GitHub-Repositories auflisten |
| `GET /api/github/activity?locale=en` | GitHub-Aktivitäten abrufen und sprachabhängig formulieren |
| `GET /api/github/tree?owner=...&repo=...&branch=...` | Baum unterstützter Quelldateien zurückgeben |
| `POST /api/github/analyze` | Branch mit `owner`, `repo` und optional `branch` analysieren |
| `GET /api/github/file?...` | Datei mit geprüftem Tree-/Pfad-/Blob-Abgleich und Größenlimit abrufen |
| `GET /auth/callback?code=...` | OAuth-Code gegen eine Supabase-Sitzung tauschen |

GitHub-Proxy-Routen benötigen eine Sitzung und ein GitHub-Zugriffstoken. API-Routen verwenden einen festgelegten GitHub-Host; Repository-, Branch- und Dateiparameter werden validiert.

## Analysegrenzen

- Repository-Auflistung: höchstens 10 Seiten bzw. 1.000 Repositories.
- Der Tree-Endpunkt lehnt Bäume mit mehr als 20.000 Einträgen oder von GitHub abgeschnittene Bäume ab.
- Pro Analyse höchstens 200 Quelldateien.
- Einzelne Quelldatei: höchstens 500 KiB; gesamte Analysedaten: 5 MiB.
- Blob-Downloads: maximal 8 parallele Worker, Timeout und begrenzte Wiederholungen.
- File Explorer: einzelne Datei bis 500 KiB; Blob-Antworten werden zusätzlich während des Streamings begrenzt.

Große Repositories können im File Explorer umfassender durchsucht werden; die statische Analyse verarbeitet eine ausgewählte Quelldateimenge und gibt Abdeckungsinformationen zurück. Nicht analysierte Konfigurations- und Dokumentationsdateien zählen nicht zu den Analysegrenzen.

## Sicherheit und Datennutzung

- Der GitHub-API-Zugriff ist auf die Berechtigungen des angemeldeten Benutzers beschränkt.
- Das GitHub-Token ist keine öffentliche Umgebungsvariable. OAuth-Client-Secret und Supabase-Service-Role-Key müssen serverseitig geheim bleiben.
- RLS muss für `selected_repositories` aktiviert sein; jede Zeile muss über `user_id` dem angemeldeten Benutzer gehören.
- Der Datei-Endpunkt gleicht den angeforderten Pfad und die Blob-SHA mit dem Repository-Baum ab und begrenzt Datei- sowie Antwortgröße.
- `.env.local`, OAuth-Secrets, Service-Role-Keys und Benutzer-Token niemals committen.

## Links

- Live-Anwendung: [repolenstwo.vercel.app](https://repolenstwo.vercel.app)
- Quellcode: [github.com/selimstone/repolens](https://github.com/selimstone/repolens)

---
<p align="center"><sub>Ihrer Codebasis nicht nur beim Durchsuchen, sondern beim Verstehen helfen.</sub></p>
