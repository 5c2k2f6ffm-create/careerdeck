# CareerDeck Stage 1 Next.js Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the existing CareerDeck static prototype into one Next.js and TypeScript application with verified `/`, `/templates`, `/dashboard`, and `/editor/[id]` routes while preserving the free student-resume positioning.

**Architecture:** Archive the current static site under `legacy/static-site/`, then build a single App Router application in the project root. Static template and demonstration-resume data are validated through Zod and consumed by focused page and component modules; no database, authentication, AI, payment, or export functionality is introduced in this stage.

**Tech Stack:** Node.js 24 LTS, npm, Next.js App Router, React, TypeScript, Zod, CSS, Vitest, React Testing Library, ESLint

---

## Implementation Principles

- Apply the approved **Apple 风格轻量整理** direction: retain the restrained
  white and light-gray CareerDeck character while tightening navigation,
  spacing, button hierarchy, and information density.
- Keep the shipped application focused on resumes; the archived PPT prototype
  must not appear in current routes or navigation.
- Verify both desktop and **移动视口** layouts before any preview is shared.
- Do not add database, authentication, AI, payment, export, or feedback
  functionality during stage one.

## File Structure

The implementation creates or changes the following files:

```text
.gitignore                                  Existing ignore rules, extended only when needed
package.json                                Project scripts and dependencies
package-lock.json                           Locked npm dependency graph
next.config.ts                              Next.js configuration
tsconfig.json                               TypeScript and path-alias configuration
eslint.config.mjs                           ESLint flat configuration
vitest.config.ts                            Vitest and jsdom configuration
vitest.setup.ts                             Testing Library matchers
app/
  globals.css                               Shared visual system and responsive layout
  layout.tsx                                Root metadata, header, footer, and document shell
  page.tsx                                  Public homepage
  not-found.tsx                             Shared not-found screen
  templates/page.tsx                        Template library route
  dashboard/page.tsx                        Demonstration resume dashboard
  editor/[id]/page.tsx                      Read-only editor frame
components/
  layout/site-header.tsx                    Shared student navigation
  layout/site-footer.tsx                    Shared footer and license link
  templates/template-card.tsx               Template presentation
  templates/template-filter.tsx             Client-side category filtering
  resumes/resume-card.tsx                   Dashboard resume presentation
  ui/empty-state.tsx                        Shared empty and unavailable state
data/
  resume-templates.ts                       Migrated template catalog
  demo-resumes.ts                           Stage-one demonstration resumes
lib/
  template-schema.ts                        Template Zod schema and parsing
  demo-resume-schema.ts                     Demonstration resume schema and lookup
public/
  careerdeck-hero.png                       Existing local hero image copied from legacy assets
scripts/
  verify-legacy.mjs                         Confirms old static site is archived
  migrate-template-data.mjs                 Converts the legacy template rows to TypeScript
  verify-preview.mjs                        Builds, starts, and probes the production preview
tests/
  content-policy.test.ts                    Prevents paid-product language in shipped UI
legacy/static-site/                         Complete copy of the original static prototype
```

## Task 1: Preserve the Existing Static Site

**Files:**
- Create: `scripts/verify-legacy.mjs`
- Create: `legacy/static-site/README.md`
- Move: `index.html`
- Move: `templates.html`
- Move: `ppt-workspace.html`
- Move: `licenses.html`
- Move: `design-preview.html`
- Move: `styles.css`
- Move: `script.js`
- Move: `assets/`
- Move: `licenses/`
- Move: `THIRD_PARTY_NOTICES.md`
- Move: `TEMPLATE_LIBRARY_PLAN.md`

- [ ] **Step 1: Write the failing archive verification**

Create `scripts/verify-legacy.mjs`:

```js
import { access } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const legacyRoot = path.join(root, "legacy", "static-site");

const archivedEntries = [
  "index.html",
  "templates.html",
  "ppt-workspace.html",
  "licenses.html",
  "design-preview.html",
  "styles.css",
  "script.js",
  "assets",
  "licenses",
  "THIRD_PARTY_NOTICES.md",
  "TEMPLATE_LIBRARY_PLAN.md",
];

const rootEntriesThatMustMove = [
  "index.html",
  "templates.html",
  "ppt-workspace.html",
  "licenses.html",
  "design-preview.html",
  "styles.css",
  "script.js",
];

for (const entry of archivedEntries) {
  await access(path.join(legacyRoot, entry));
}

for (const entry of rootEntriesThatMustMove) {
  try {
    await access(path.join(root, entry));
    throw new Error(`${entry} still exists in the project root`);
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }
  }
}

console.log("Legacy static site is archived.");
```

- [ ] **Step 2: Run the archive verification and confirm it fails**

Run:

```powershell
$node = Get-ChildItem .tools\node -Recurse -Filter node.exe | Select-Object -First 1 -ExpandProperty FullName
& $node scripts\verify-legacy.mjs
```

Expected: FAIL because `legacy/static-site/index.html` and the other archived files do not exist yet.

- [ ] **Step 3: Move the original site into the archive**

Run:

```powershell
New-Item -ItemType Directory -Force legacy\static-site | Out-Null
$entries = @(
  'index.html',
  'templates.html',
  'ppt-workspace.html',
  'licenses.html',
  'design-preview.html',
  'styles.css',
  'script.js',
  'assets',
  'licenses',
  'THIRD_PARTY_NOTICES.md',
  'TEMPLATE_LIBRARY_PLAN.md'
)
foreach ($entry in $entries) {
  Move-Item -LiteralPath $entry -Destination legacy\static-site
}
```

- [ ] **Step 4: Document the legacy archive**

Create `legacy/static-site/README.md`:

```markdown
# CareerDeck Legacy Static Prototype

This directory preserves the original HTML, CSS, JavaScript, template catalog,
license files, visual prototype, and PPT workspace that existed before the
Next.js migration.

The files are retained for visual comparison and recovery only. They are not
served by the current CareerDeck application.

The PPT prototype is intentionally excluded from the stage-one product surface.
Future PPT work should be introduced as an independent module under dedicated
routes rather than mixed into the resume routes.
```

- [ ] **Step 5: Run the archive verification and confirm it passes**

Run:

```powershell
& $node scripts\verify-legacy.mjs
```

Expected:

```text
Legacy static site is archived.
```

- [ ] **Step 6: Commit the archive**

Run:

```powershell
$git = '.\.tools\mingit\cmd\git.exe'
& $git add legacy scripts\verify-legacy.mjs
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'chore: archive legacy static site'
```

Expected: one commit containing the archived prototype and verification script.

## Task 2: Scaffold Next.js, TypeScript, Linting, and Tests

**Files:**
- Create: `package.json`
- Create: `package-lock.json`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `eslint.config.mjs`
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Create: `app/layout.tsx`
- Create: `app/page.tsx`
- Create: `app/globals.css`
- Create: `components/layout/site-header.tsx`
- Test: `components/layout/site-header.test.tsx`

- [ ] **Step 1: Create the package manifest**

Create `package.json`:

```json
{
  "name": "careerdeck",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "verify:legacy": "node scripts/verify-legacy.mjs",
    "verify:preview": "node scripts/verify-preview.mjs",
    "verify": "npm run verify:legacy && npm run typecheck && npm run lint && npm run test && npm run build && npm run verify:preview"
  },
  "dependencies": {
    "next": "latest",
    "react": "latest",
    "react-dom": "latest",
    "zod": "latest"
  },
  "devDependencies": {
    "@eslint/eslintrc": "latest",
    "@testing-library/jest-dom": "latest",
    "@testing-library/react": "latest",
    "@types/node": "latest",
    "@types/react": "latest",
    "@types/react-dom": "latest",
    "eslint": "latest",
    "eslint-config-next": "latest",
    "jsdom": "latest",
    "typescript": "latest",
    "vitest": "latest"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run:

```powershell
$nodeDir = Split-Path $node -Parent
$env:Path = "$nodeDir;$env:Path"
& (Join-Path $nodeDir 'npm.cmd') install
```

Expected: `package-lock.json` and `node_modules/` are created with no installation error.

- [ ] **Step 3: Add TypeScript, Next.js, ESLint, and Vitest configuration**

Create `next.config.ts`:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts"
  ],
  "exclude": ["node_modules", "legacy"]
}
```

Create `eslint.config.mjs`:

```js
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

export default [
  {
    ignores: [".next/**", "legacy/**", "coverage/**", ".tools/**"],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];
```

Create `vitest.config.ts`:

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
  },
});
```

Create `vitest.setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 4: Write the failing shared-header test**

Create `components/layout/site-header.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteHeader } from "@/components/layout/site-header";

describe("SiteHeader", () => {
  it("links students to the main CareerDeck routes", () => {
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "CareerDeck 首页" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "模板库" })).toHaveAttribute(
      "href",
      "/templates",
    );
    expect(screen.getByRole("link", { name: "我的简历" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByRole("link", { name: "新建简历" })).toHaveAttribute(
      "href",
      "/editor/new",
    );
  });
});
```

- [ ] **Step 5: Run the test and confirm it fails**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- components/layout/site-header.test.tsx
```

Expected: FAIL because `components/layout/site-header.tsx` does not exist.

- [ ] **Step 6: Implement the minimal application shell**

Create `components/layout/site-header.tsx`:

```tsx
import Link from "next/link";

const navigation = [
  { href: "/templates", label: "模板库" },
  { href: "/dashboard", label: "我的简历" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="CareerDeck 首页">
        <span className="brand-mark" aria-hidden="true">
          C
        </span>
        <span>CareerDeck</span>
      </Link>

      <nav className="site-navigation" aria-label="学生端主导航">
        {navigation.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
      </nav>

      <Link className="button button-primary header-action" href="/editor/new">
        新建简历
      </Link>
    </header>
  );
}
```

Create `app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteHeader } from "@/components/layout/site-header";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CareerDeck | 免费学生简历工具",
    template: "%s | CareerDeck",
  },
  description: "面向大学生的免费简历模板与简历制作工具。",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
```

Create `app/page.tsx`:

```tsx
export default function HomePage() {
  return (
    <main className="page-shell">
      <h1>免费完成简历，从模板开始</h1>
    </main>
  );
}
```

Create `app/globals.css`:

```css
:root {
  --background: #f5f5f7;
  --surface: #ffffff;
  --surface-muted: #f0f1f3;
  --text: #17171a;
  --text-muted: #696970;
  --line: #dedfe3;
  --accent: #111827;
  --accent-contrast: #ffffff;
  --radius: 8px;
  --content-width: 1180px;
}

* {
  box-sizing: border-box;
}

html {
  color-scheme: light;
}

body {
  margin: 0;
  color: var(--text);
  background: var(--background);
  font-family:
    Inter, "SF Pro Display", "Segoe UI", "Microsoft YaHei", sans-serif;
}

a {
  color: inherit;
  text-decoration: none;
}

button,
input {
  font: inherit;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 20;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  min-height: 64px;
  padding: 0 max(24px, calc((100vw - var(--content-width)) / 2));
  border-bottom: 1px solid rgba(222, 223, 227, 0.9);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(16px);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  width: fit-content;
  font-weight: 750;
}

.brand-mark {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 7px;
  color: var(--accent-contrast);
  background: var(--accent);
}

.site-navigation {
  display: flex;
  align-items: center;
  gap: 28px;
  color: var(--text-muted);
  font-size: 14px;
}

.site-navigation a:hover {
  color: var(--text);
}

.header-action {
  justify-self: end;
}

.button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 7px;
  font-weight: 650;
}

.button-primary {
  color: var(--accent-contrast);
  background: var(--accent);
}

.button-secondary {
  border-color: var(--line);
  background: var(--surface);
}

.page-shell {
  width: min(var(--content-width), calc(100% - 40px));
  margin: 0 auto;
}

@media (max-width: 760px) {
  .site-header {
    grid-template-columns: 1fr auto;
    padding: 0 18px;
  }

  .site-navigation {
    display: none;
  }

  .page-shell {
    width: min(100% - 28px, var(--content-width));
  }
}
```

- [ ] **Step 7: Run the shared-header test**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- components/layout/site-header.test.tsx
```

Expected: PASS.

- [ ] **Step 8: Run type checking**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') run typecheck
```

Expected: exit code `0`.

- [ ] **Step 9: Commit the scaffold**

Run:

```powershell
& $git add package.json package-lock.json next.config.ts tsconfig.json eslint.config.mjs vitest.config.ts vitest.setup.ts app components
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'build: scaffold nextjs application'
```

## Task 3: Migrate and Validate Resume Template Data

**Files:**
- Create: `lib/template-schema.ts`
- Create: `lib/template-schema.test.ts`
- Create: `data/resume-templates.ts`
- Create: `scripts/migrate-template-data.mjs`

- [ ] **Step 1: Write the failing template-schema test**

Create `lib/template-schema.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { resumeTemplates } from "@/data/resume-templates";
import { parseResumeTemplates } from "@/lib/template-schema";

describe("resume template catalog", () => {
  it("parses every migrated template", () => {
    expect(() => parseResumeTemplates(resumeTemplates)).not.toThrow();
  });

  it("keeps exactly five launch templates with unique ranks", () => {
    const featured = resumeTemplates.filter((template) => template.featured);
    const ranks = featured.map((template) => template.featuredRank);

    expect(featured).toHaveLength(5);
    expect(new Set(ranks).size).toBe(5);
    expect(ranks.every((rank) => typeof rank === "number")).toBe(true);
  });

  it("keeps every template id unique", () => {
    const ids = resumeTemplates.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
```

- [ ] **Step 2: Run the template-schema test and confirm it fails**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- lib/template-schema.test.ts
```

Expected: FAIL because the schema and data modules do not exist.

- [ ] **Step 3: Implement the template schema**

Create `lib/template-schema.ts`:

```ts
import { z } from "zod";

export const templateCategories = [
  "core",
  "campus",
  "tech",
  "business",
  "creative",
  "layout",
] as const;

export const templateCategorySchema = z.enum(templateCategories);

export const resumeTemplateSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    sourceFamily: z.string().min(1),
    category: templateCategorySchema,
    description: z.string().min(1),
    preview: z.string(),
    featured: z.boolean(),
    featuredRank: z.number().int().positive().nullable(),
    status: z.enum(["live", "planned"]),
  })
  .superRefine((template, context) => {
    if (template.featured && template.featuredRank === null) {
      context.addIssue({
        code: "custom",
        message: "Featured templates require a featuredRank.",
        path: ["featuredRank"],
      });
    }

    if (!template.featured && template.featuredRank !== null) {
      context.addIssue({
        code: "custom",
        message: "Planned templates cannot have a featuredRank.",
        path: ["featuredRank"],
      });
    }
  });

export const resumeTemplateListSchema = z.array(resumeTemplateSchema);

export type ResumeTemplate = z.infer<typeof resumeTemplateSchema>;
export type TemplateCategory = z.infer<typeof templateCategorySchema>;

export function parseResumeTemplates(input: unknown) {
  return resumeTemplateListSchema.parse(input);
}
```

- [ ] **Step 4: Write the deterministic legacy-data migration script**

Create `scripts/migrate-template-data.mjs`:

```js
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const sourcePath = path.join(root, "legacy", "static-site", "script.js");
const destinationPath = path.join(root, "data", "resume-templates.ts");
const source = await readFile(sourcePath, "utf8");

const declaration = "const resumeTemplateRows = [";
const declarationIndex = source.indexOf(declaration);

if (declarationIndex === -1) {
  throw new Error("resumeTemplateRows declaration was not found.");
}

const arrayStart = source.indexOf("[", declarationIndex);
const arrayEnd = source.indexOf("\n];", arrayStart);

if (arrayStart === -1 || arrayEnd === -1) {
  throw new Error("resumeTemplateRows array boundaries were not found.");
}

const arrayLiteral = source.slice(arrayStart, arrayEnd + 2);
const rows = vm.runInNewContext(arrayLiteral, Object.create(null), {
  timeout: 1_000,
});

if (!Array.isArray(rows) || rows.length === 0) {
  throw new Error("The legacy template catalog is empty.");
}

const serializedRows = JSON.stringify(rows, null, 2);
const output = `import {
  parseResumeTemplates,
  type ResumeTemplate,
  type TemplateCategory,
} from "@/lib/template-schema";

type LegacyTemplateRow = readonly [
  id: string,
  name: string,
  sourceFamily: string,
  category: TemplateCategory,
  description: string,
  preview?: string,
  featuredRank?: number | null,
];

const resumeTemplateRows = ${serializedRows} as const satisfies readonly LegacyTemplateRow[];

const migratedTemplates: ResumeTemplate[] = resumeTemplateRows.map(
  ([
    id,
    name,
    sourceFamily,
    category,
    description,
    preview = "",
    featuredRank = null,
  ]): ResumeTemplate => ({
    id,
    name,
    sourceFamily,
    category,
    description,
    preview,
    featured: featuredRank !== null,
    featuredRank,
    status: featuredRank !== null ? "live" : "planned",
  }),
);

export const resumeTemplates = parseResumeTemplates(migratedTemplates);

export const featuredResumeTemplates = resumeTemplates
  .filter((template) => template.featured)
  .sort(
    (left, right) =>
      (left.featuredRank ?? Number.MAX_SAFE_INTEGER) -
      (right.featuredRank ?? Number.MAX_SAFE_INTEGER),
  );
`;

await writeFile(destinationPath, output, "utf8");
console.log(`Migrated ${rows.length} resume templates.`);
```

- [ ] **Step 5: Run the migration script**

Run:

```powershell
New-Item -ItemType Directory -Force data | Out-Null
& $node scripts\migrate-template-data.mjs
```

Expected:

```text
Migrated 50 resume templates.
```

- [ ] **Step 6: Run the template-schema tests**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- lib/template-schema.test.ts
```

Expected: all three tests PASS.

- [ ] **Step 7: Commit the template catalog**

Run:

```powershell
& $git add data\resume-templates.ts lib\template-schema.ts lib\template-schema.test.ts scripts\migrate-template-data.mjs
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'feat: migrate resume template catalog'
```

## Task 4: Build Shared Cards, Footer, and Empty States

**Files:**
- Create: `components/layout/site-footer.tsx`
- Create: `components/templates/template-card.tsx`
- Create: `components/resumes/resume-card.tsx`
- Create: `components/ui/empty-state.tsx`
- Create: `components/templates/template-card.test.tsx`
- Modify: `app/layout.tsx`
- Modify: `app/globals.css`

- [ ] **Step 1: Write the failing template-card test**

Create `components/templates/template-card.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TemplateCard } from "@/components/templates/template-card";
import type { ResumeTemplate } from "@/lib/template-schema";

const liveTemplate: ResumeTemplate = {
  id: "professional",
  name: "专业标准",
  sourceFamily: "Professional",
  category: "core",
  description: "适合实习、校招和管培生。",
  preview: "professional",
  featured: true,
  featuredRank: 1,
  status: "live",
};

const plannedTemplate: ResumeTemplate = {
  ...liveTemplate,
  id: "planned",
  name: "规划模板",
  featured: false,
  featuredRank: null,
  status: "planned",
};

describe("TemplateCard", () => {
  it("links live templates to a new editor route", () => {
    render(<TemplateCard template={liveTemplate} />);
    expect(screen.getByRole("link", { name: "使用专业标准模板" })).toHaveAttribute(
      "href",
      "/editor/new?template=professional",
    );
  });

  it("labels planned templates without a creation link", () => {
    render(<TemplateCard template={plannedTemplate} />);
    expect(screen.getByText("规划中")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- components/templates/template-card.test.tsx
```

Expected: FAIL because the card component does not exist.

- [ ] **Step 3: Implement the shared components**

Create `components/templates/template-card.tsx`:

```tsx
import Link from "next/link";

import type { ResumeTemplate } from "@/lib/template-schema";

export function TemplateCard({ template }: { template: ResumeTemplate }) {
  return (
    <article className="template-card">
      <div className={`template-preview template-preview-${template.preview}`}>
        <span className="template-preview-line template-preview-line-wide" />
        <span className="template-preview-line" />
        <span className="template-preview-line template-preview-line-short" />
      </div>

      <div className="template-card-copy">
        <div className="template-card-heading">
          <strong>{template.name}</strong>
          <span className="status-label">
            {template.status === "live" ? "可使用" : "规划中"}
          </span>
        </div>
        <p>{template.description}</p>
      </div>

      {template.status === "live" ? (
        <Link
          className="text-link"
          href={`/editor/new?template=${template.id}`}
          aria-label={`使用${template.name}模板`}
        >
          使用模板
        </Link>
      ) : null}
    </article>
  );
}
```

Create `components/layout/site-footer.tsx`:

```tsx
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>CareerDeck · 面向学生的免费简历工具</p>
      <Link href="/licenses">第三方许可</Link>
    </footer>
  );
}
```

Create `components/ui/empty-state.tsx`:

```tsx
import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="empty-state">
      <h1>{title}</h1>
      <p>{description}</p>
      {action}
    </section>
  );
}
```

Create `components/resumes/resume-card.tsx`:

```tsx
import Link from "next/link";

import type { DemoResume } from "@/lib/demo-resume-schema";

export function ResumeCard({ resume }: { resume: DemoResume }) {
  return (
    <article className="resume-card">
      <div className={`resume-card-preview resume-card-preview-${resume.theme}`}>
        <span />
        <span />
        <span />
      </div>
      <div>
        <strong>{resume.title}</strong>
        <p>{resume.updatedLabel}</p>
      </div>
      <Link className="text-link" href={`/editor/${resume.id}`}>
        查看结构
      </Link>
    </article>
  );
}
```

- [ ] **Step 4: Add the footer to the root layout**

Replace `app/layout.tsx` with:

```tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CareerDeck | 免费学生简历工具",
    template: "%s | CareerDeck",
  },
  description: "面向大学生的免费简历模板与简历制作工具。",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
```

- [ ] **Step 5: Add shared card and footer styles**

Append to `app/globals.css`:

```css
.site-footer {
  display: flex;
  width: min(var(--content-width), calc(100% - 40px));
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin: 72px auto 0;
  padding: 28px 0 36px;
  border-top: 1px solid var(--line);
  color: var(--text-muted);
  font-size: 13px;
}

.template-card,
.resume-card {
  display: grid;
  gap: 16px;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
}

.template-preview,
.resume-card-preview {
  min-height: 210px;
  padding: 24px;
  border: 1px solid var(--line);
  background: #fafafa;
}

.template-preview-line,
.resume-card-preview span {
  display: block;
  width: 70%;
  height: 6px;
  margin-bottom: 11px;
  background: #cfd1d6;
}

.template-preview-line-wide {
  width: 88%;
}

.template-preview-line-short,
.resume-card-preview span:last-child {
  width: 46%;
}

.template-card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.template-card-copy p,
.resume-card p {
  margin: 7px 0 0;
  color: var(--text-muted);
  line-height: 1.55;
}

.status-label {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
}

.text-link {
  width: fit-content;
  font-size: 14px;
  font-weight: 700;
}

.empty-state {
  width: min(620px, calc(100% - 32px));
  margin: 96px auto;
  padding: 36px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  text-align: center;
}

.empty-state p {
  color: var(--text-muted);
  line-height: 1.65;
}

@media (max-width: 760px) {
  .site-footer {
    width: min(100% - 28px, var(--content-width));
    align-items: flex-start;
    flex-direction: column;
  }
}
```

- [ ] **Step 6: Run the card test and all existing tests**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test
```

Expected: all tests PASS.

- [ ] **Step 7: Commit shared UI**

Run:

```powershell
& $git add app components
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'feat: add shared career deck ui'
```

## Task 5: Build the Homepage

**Files:**
- Create: `app/home-page.test.tsx`
- Modify: `app/page.tsx`
- Modify: `app/globals.css`
- Copy: `legacy/static-site/assets/hero-bg-image2.png` to `public/careerdeck-hero.png`

- [ ] **Step 1: Write the failing homepage test**

Create `app/home-page.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/page";

describe("HomePage", () => {
  it("presents CareerDeck as a free student resume tool", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        name: "免费完成简历，从模板开始",
        level: 1,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "浏览模板" })).toHaveAttribute(
      "href",
      "/templates",
    );
    expect(screen.getByRole("link", { name: "进入工作台" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
  });
});
```

- [ ] **Step 2: Run the homepage test and confirm it fails**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- app/home-page.test.tsx
```

Expected: FAIL because the action links and homepage sections do not exist.

- [ ] **Step 3: Copy the local hero asset**

Run:

```powershell
New-Item -ItemType Directory -Force public | Out-Null
Copy-Item -LiteralPath legacy\static-site\assets\hero-bg-image2.png -Destination public\careerdeck-hero.png
```

- [ ] **Step 4: Implement the homepage**

Replace `app/page.tsx` with:

```tsx
import Image from "next/image";
import Link from "next/link";

import { TemplateCard } from "@/components/templates/template-card";
import { featuredResumeTemplates } from "@/data/resume-templates";

const freePrinciples = [
  "所有简历模板永久免费",
  "简历编辑与保存永久免费",
  "PDF、DOCX 和 JSON 导出永久免费",
];

export default function HomePage() {
  return (
    <main>
      <section className="home-hero page-shell">
        <div className="home-hero-copy">
          <p className="eyebrow">CareerDeck 学生简历工具</p>
          <h1>免费完成简历，从模板开始</h1>
          <p className="hero-description">
            选择适合校招、实习与升学申请的简历模板，整理经历并建立清晰的求职材料。
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/dashboard">
              进入工作台
            </Link>
            <Link className="button button-secondary" href="/templates">
              浏览模板
            </Link>
          </div>
        </div>
        <Image
          className="home-hero-image"
          src="/careerdeck-hero.png"
          alt="CareerDeck 简历工作区预览"
          width={760}
          height={560}
          priority
        />
      </section>

      <section className="section-shell page-shell">
        <div className="section-heading">
          <p className="eyebrow">精选模板</p>
          <h2>从清晰、可投递的版式开始</h2>
        </div>
        <div className="template-grid template-grid-featured">
          {featuredResumeTemplates.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </div>
      </section>

      <section className="section-shell page-shell">
        <div className="section-heading">
          <p className="eyebrow">始终免费</p>
          <h2>核心简历能力不设置付费门槛</h2>
        </div>
        <div className="principle-grid">
          {freePrinciples.map((principle, index) => (
            <article key={principle}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{principle}</strong>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
```

- [ ] **Step 5: Add homepage styles**

Append to `app/globals.css`:

```css
.home-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(320px, 0.95fr);
  gap: 56px;
  align-items: center;
  min-height: 620px;
  padding-block: 72px;
}

.home-hero h1,
.section-heading h2 {
  margin: 0;
  letter-spacing: 0;
}

.home-hero h1 {
  max-width: 720px;
  font-size: clamp(42px, 6vw, 72px);
  line-height: 1.08;
}

.eyebrow {
  margin: 0 0 14px;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 700;
}

.hero-description {
  max-width: 620px;
  margin: 22px 0 0;
  color: var(--text-muted);
  font-size: 18px;
  line-height: 1.7;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 30px;
}

.home-hero-image {
  width: 100%;
  height: auto;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  object-fit: cover;
}

.section-shell {
  padding-block: 56px;
}

.section-heading {
  max-width: 720px;
  margin-bottom: 26px;
}

.section-heading h2 {
  font-size: clamp(30px, 4vw, 48px);
  line-height: 1.15;
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.template-grid-featured .template-card:first-child {
  grid-column: span 2;
}

.principle-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.principle-grid article {
  display: grid;
  min-height: 150px;
  align-content: space-between;
  padding: 22px;
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.principle-grid span {
  color: var(--text-muted);
  font-size: 12px;
}

@media (max-width: 900px) {
  .home-hero {
    grid-template-columns: 1fr;
    gap: 30px;
    min-height: auto;
  }

  .template-grid,
  .principle-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .home-hero {
    padding-block: 48px;
  }

  .home-hero h1 {
    font-size: 42px;
  }

  .template-grid,
  .principle-grid {
    grid-template-columns: 1fr;
  }

  .template-grid-featured .template-card:first-child {
    grid-column: auto;
  }
}
```

- [ ] **Step 6: Run the homepage test**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- app/home-page.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit the homepage**

Run:

```powershell
& $git add app public\careerdeck-hero.png
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'feat: migrate careedeck homepage'
```

## Task 6: Build the Filterable Template Library

**Files:**
- Create: `components/templates/template-filter.tsx`
- Create: `components/templates/template-filter.test.tsx`
- Create: `app/templates/page.tsx`
- Modify: `app/globals.css`

- [ ] **Step 1: Write the failing template-filter test**

Create `components/templates/template-filter.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TemplateFilter } from "@/components/templates/template-filter";
import type { ResumeTemplate } from "@/lib/template-schema";

const templates: ResumeTemplate[] = [
  {
    id: "core-template",
    name: "通用模板",
    sourceFamily: "Core",
    category: "core",
    description: "通用",
    preview: "paper",
    featured: true,
    featuredRank: 1,
    status: "live",
  },
  {
    id: "tech-template",
    name: "技术模板",
    sourceFamily: "Tech",
    category: "tech",
    description: "技术",
    preview: "graphite",
    featured: false,
    featuredRank: null,
    status: "planned",
  },
];

describe("TemplateFilter", () => {
  it("shows only the selected template category", () => {
    render(<TemplateFilter templates={templates} />);

    fireEvent.click(screen.getByRole("button", { name: "技术 / 产品" }));

    expect(screen.getByText("技术模板")).toBeInTheDocument();
    expect(screen.queryByText("通用模板")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the filter test and confirm it fails**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- components/templates/template-filter.test.tsx
```

Expected: FAIL because `TemplateFilter` does not exist.

- [ ] **Step 3: Implement the client-side filter**

Create `components/templates/template-filter.tsx`:

```tsx
"use client";

import { useMemo, useState } from "react";

import { TemplateCard } from "@/components/templates/template-card";
import type {
  ResumeTemplate,
  TemplateCategory,
} from "@/lib/template-schema";

type FilterValue = "featured" | "all" | TemplateCategory;

const filters: Array<{ label: string; value: FilterValue }> = [
  { label: "精选上线", value: "featured" },
  { label: "ATS / 通用", value: "core" },
  { label: "校招 / 学术", value: "campus" },
  { label: "技术 / 产品", value: "tech" },
  { label: "商务 / 行业", value: "business" },
  { label: "设计 / 创意", value: "creative" },
  { label: "版式结构", value: "layout" },
  { label: "全部模板", value: "all" },
];

export function TemplateFilter({ templates }: { templates: ResumeTemplate[] }) {
  const [activeFilter, setActiveFilter] = useState<FilterValue>("featured");

  const visibleTemplates = useMemo(() => {
    if (activeFilter === "all") {
      return templates;
    }

    if (activeFilter === "featured") {
      return templates.filter((template) => template.featured);
    }

    return templates.filter((template) => template.category === activeFilter);
  }, [activeFilter, templates]);

  return (
    <div>
      <div className="filter-bar" aria-label="简历模板筛选">
        {filters.map((filter) => (
          <button
            className={filter.value === activeFilter ? "filter-active" : ""}
            key={filter.value}
            type="button"
            onClick={() => setActiveFilter(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <p className="result-count">当前展示 {visibleTemplates.length} 款模板</p>

      <div className="template-grid">
        {visibleTemplates.map((template) => (
          <TemplateCard key={template.id} template={template} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Implement the templates page**

Create `app/templates/page.tsx`:

```tsx
import type { Metadata } from "next";

import { TemplateFilter } from "@/components/templates/template-filter";
import { resumeTemplates } from "@/data/resume-templates";

export const metadata: Metadata = {
  title: "简历模板库",
};

export default function TemplatesPage() {
  return (
    <main className="page-shell route-page">
      <header className="route-heading">
        <p className="eyebrow">简历模板库</p>
        <h1>选择适合投递场景的简历结构</h1>
        <p>
          模板只区分内容组织和视觉结构，不设置付费模板或导出限制。
        </p>
      </header>
      <TemplateFilter templates={resumeTemplates} />
    </main>
  );
}
```

- [ ] **Step 5: Add template-library styles**

Append to `app/globals.css`:

```css
.route-page {
  padding-block: 64px;
}

.route-heading {
  max-width: 760px;
  margin-bottom: 34px;
}

.route-heading h1 {
  margin: 0;
  font-size: clamp(36px, 5vw, 58px);
  line-height: 1.12;
}

.route-heading > p:last-child {
  color: var(--text-muted);
  line-height: 1.7;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.filter-bar button {
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
  color: var(--text-muted);
  background: var(--surface);
  cursor: pointer;
}

.filter-bar button.filter-active {
  border-color: var(--accent);
  color: var(--accent-contrast);
  background: var(--accent);
}

.result-count {
  margin: 0 0 20px;
  color: var(--text-muted);
  font-size: 13px;
}
```

- [ ] **Step 6: Run the filter test**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- components/templates/template-filter.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit the templates page**

Run:

```powershell
& $git add app\templates components\templates app\globals.css
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'feat: add filterable template library'
```

## Task 7: Build the Demonstration Dashboard

**Files:**
- Create: `lib/demo-resume-schema.ts`
- Create: `lib/demo-resume-schema.test.ts`
- Create: `data/demo-resumes.ts`
- Create: `app/dashboard/page.tsx`
- Modify: `app/globals.css`

- [ ] **Step 1: Write the failing demonstration-resume test**

Create `lib/demo-resume-schema.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { demoResumes, findDemoResume } from "@/data/demo-resumes";
import { parseDemoResumes } from "@/lib/demo-resume-schema";

describe("demonstration resumes", () => {
  it("validates the dashboard data", () => {
    expect(() => parseDemoResumes(demoResumes)).not.toThrow();
  });

  it("finds a resume by id", () => {
    expect(findDemoResume("campus-internship")?.title).toBe("校招实习简历");
  });

  it("returns undefined for an unknown resume", () => {
    expect(findDemoResume("missing")).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- lib/demo-resume-schema.test.ts
```

Expected: FAIL because the schema and data modules do not exist.

- [ ] **Step 3: Implement demonstration-resume validation**

Create `lib/demo-resume-schema.ts`:

```ts
import { z } from "zod";

export const demoResumeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  templateId: z.string().min(1),
  updatedLabel: z.string().min(1),
  theme: z.enum(["light", "graphite"]),
  summary: z.string().min(1),
});

export const demoResumeListSchema = z.array(demoResumeSchema);

export type DemoResume = z.infer<typeof demoResumeSchema>;

export function parseDemoResumes(input: unknown) {
  return demoResumeListSchema.parse(input);
}
```

Create `data/demo-resumes.ts`:

```ts
import {
  parseDemoResumes,
  type DemoResume,
} from "@/lib/demo-resume-schema";

const resumes: DemoResume[] = [
  {
    id: "campus-internship",
    title: "校招实习简历",
    templateId: "professional",
    updatedLabel: "演示内容 · 专业标准模板",
    theme: "light",
    summary: "教育经历、实习经历与项目经历的单页结构。",
  },
  {
    id: "product-portfolio",
    title: "产品项目简历",
    templateId: "clean",
    updatedLabel: "演示内容 · 清爽留白模板",
    theme: "graphite",
    summary: "突出项目目标、个人职责、行动与结果。",
  },
];

export const demoResumes = parseDemoResumes(resumes);

export function findDemoResume(id: string) {
  return demoResumes.find((resume) => resume.id === id);
}
```

- [ ] **Step 4: Implement the dashboard**

Create `app/dashboard/page.tsx`:

```tsx
import type { Metadata } from "next";
import Link from "next/link";

import { ResumeCard } from "@/components/resumes/resume-card";
import { demoResumes } from "@/data/demo-resumes";

export const metadata: Metadata = {
  title: "我的简历",
};

export default function DashboardPage() {
  return (
    <main className="page-shell route-page">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">我的简历</p>
          <h1>从清晰的内容结构开始</h1>
          <p>当前展示内容用于验证阶段 1 页面结构，不代表已经保存的个人数据。</p>
        </div>
        <Link className="button button-primary" href="/editor/new">
          新建简历
        </Link>
      </div>

      <div className="dashboard-toolbar">
        <label>
          <span className="sr-only">搜索简历</span>
          <input type="search" placeholder="搜索简历" disabled />
        </label>
        <span>阶段 1 演示视图</span>
      </div>

      <div className="resume-grid">
        {demoResumes.map((resume) => (
          <ResumeCard key={resume.id} resume={resume} />
        ))}
      </div>
    </main>
  );
}
```

- [ ] **Step 5: Add dashboard styles**

Append to `app/globals.css`:

```css
.dashboard-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 30px;
}

.dashboard-heading h1 {
  margin: 0;
  font-size: clamp(36px, 5vw, 56px);
}

.dashboard-heading p:last-child {
  color: var(--text-muted);
}

.dashboard-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 12px 0;
  border-block: 1px solid var(--line);
  color: var(--text-muted);
  font-size: 13px;
}

.dashboard-toolbar input {
  width: min(320px, 70vw);
  min-height: 40px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--surface);
}

.resume-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-top: 24px;
}

.resume-card-preview-graphite {
  color: white;
  background: #2f333a;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 700px) {
  .dashboard-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .dashboard-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .resume-grid {
    grid-template-columns: 1fr;
  }
}
```

- [ ] **Step 6: Run the demonstration-resume tests**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- lib/demo-resume-schema.test.ts
```

Expected: all tests PASS.

- [ ] **Step 7: Commit the dashboard**

Run:

```powershell
& $git add app\dashboard components\resumes data\demo-resumes.ts lib\demo-resume-schema.ts lib\demo-resume-schema.test.ts app\globals.css
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'feat: add demonstration resume dashboard'
```

## Task 8: Build the Read-Only Editor Frame and Not-Found Screen

**Files:**
- Create: `app/editor/[id]/page.tsx`
- Create: `app/editor/editor-page.test.tsx`
- Create: `app/not-found.tsx`
- Modify: `app/globals.css`

- [ ] **Step 1: Write the failing editor-page test**

Create `app/editor/editor-page.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import EditorPage from "@/app/editor/[id]/page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

describe("EditorPage", () => {
  it("shows a read-only editor structure for a known demonstration resume", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });

    render(page);

    expect(screen.getByText("内容结构")).toBeInTheDocument();
    expect(screen.getByText("简历预览")).toBeInTheDocument();
    expect(screen.getByText("只读结构预览")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the editor test and confirm it fails**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- app/editor/editor-page.test.tsx
```

Expected: FAIL because the editor page does not exist.

- [ ] **Step 3: Implement the editor frame**

Create `app/editor/[id]/page.tsx`:

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { findDemoResume } from "@/data/demo-resumes";

export const metadata: Metadata = {
  title: "简历结构预览",
};

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const resume =
    id === "new"
      ? {
          id: "new",
          title: "新简历",
          templateId: "professional",
          updatedLabel: "阶段 1 页面框架",
          theme: "light" as const,
          summary: "选择模板后将在后续阶段进入实际编辑流程。",
        }
      : findDemoResume(id);

  if (!resume) {
    notFound();
  }

  return (
    <main className="editor-shell">
      <header className="editor-toolbar">
        <div>
          <p className="eyebrow">只读结构预览</p>
          <h1>{resume.title}</h1>
        </div>
        <Link className="button button-secondary" href="/dashboard">
          返回工作台
        </Link>
      </header>

      <div className="editor-layout">
        <section className="editor-panel" aria-labelledby="content-structure-title">
          <h2 id="content-structure-title">内容结构</h2>
          <p>{resume.summary}</p>
          <div className="editor-section-list">
            <span>基本信息</span>
            <span>教育经历</span>
            <span>实习经历</span>
            <span>项目经历</span>
            <span>技能与证书</span>
          </div>
          <p className="editor-note">
            阶段 1 不提供内容编辑、保存、导出或 AI 操作。
          </p>
        </section>

        <section className="editor-preview" aria-labelledby="resume-preview-title">
          <h2 id="resume-preview-title">简历预览</h2>
          <article className="resume-paper">
            <strong>{resume.title}</strong>
            <span />
            <span />
            <span />
            <span />
          </article>
        </section>
      </div>
    </main>
  );
}
```

Create `app/not-found.tsx`:

```tsx
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";

export default function NotFoundPage() {
  return (
    <EmptyState
      title="没有找到这个页面"
      description="链接可能已经失效，或对应的简历演示内容不存在。"
      action={
        <Link className="button button-primary" href="/dashboard">
          返回工作台
        </Link>
      }
    />
  );
}
```

- [ ] **Step 4: Add editor styles**

Append to `app/globals.css`:

```css
.editor-shell {
  width: min(1380px, calc(100% - 32px));
  margin: 0 auto;
  padding-block: 28px 64px;
}

.editor-toolbar {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 20px;
}

.editor-toolbar h1 {
  margin: 0;
  font-size: clamp(30px, 4vw, 46px);
}

.editor-layout {
  display: grid;
  grid-template-columns: minmax(260px, 0.72fr) minmax(420px, 1.28fr);
  min-height: 720px;
  border: 1px solid var(--line);
  background: var(--surface);
}

.editor-panel,
.editor-preview {
  padding: 26px;
}

.editor-panel {
  border-right: 1px solid var(--line);
}

.editor-panel > p,
.editor-note {
  color: var(--text-muted);
  line-height: 1.65;
}

.editor-section-list {
  display: grid;
  gap: 8px;
  margin-block: 24px;
}

.editor-section-list span {
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
}

.editor-preview {
  background: var(--surface-muted);
}

.resume-paper {
  width: min(720px, 100%);
  min-height: 760px;
  margin: 20px auto 0;
  padding: 56px;
  border: 1px solid var(--line);
  background: white;
  box-shadow: 0 18px 45px rgba(0, 0, 0, 0.08);
}

.resume-paper strong {
  display: block;
  margin-bottom: 30px;
  font-size: 30px;
}

.resume-paper span {
  display: block;
  width: 100%;
  height: 7px;
  margin-bottom: 16px;
  background: #d5d7dc;
}

.resume-paper span:nth-child(3) {
  width: 78%;
}

.resume-paper span:nth-child(4) {
  width: 91%;
}

.resume-paper span:nth-child(5) {
  width: 60%;
}

@media (max-width: 900px) {
  .editor-layout {
    grid-template-columns: 1fr;
  }

  .editor-panel {
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }
}

@media (max-width: 620px) {
  .editor-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .resume-paper {
    min-height: 560px;
    padding: 30px;
  }
}
```

- [ ] **Step 5: Run the editor test**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- app/editor/editor-page.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit the editor frame**

Run:

```powershell
& $git add app\editor app\not-found.tsx app\globals.css
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'feat: add read only editor frame'
```

## Task 9: Add the License Route and Free-Product Policy Test

**Files:**
- Create: `app/licenses/page.tsx`
- Create: `tests/content-policy.test.ts`
- Modify: `app/globals.css`

- [ ] **Step 1: Write the failing content-policy test**

Create `tests/content-policy.test.ts`:

```ts
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";

const shippedDirectories = ["app", "components", "data", "lib"];
const forbiddenPhrases = ["价格", "套餐", "支付", "购买次数", "升级会员"];
const extensions = new Set([".ts", ".tsx", ".css"]);

async function collectFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)));
    } else if (extensions.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}

describe("CareerDeck free-product policy", () => {
  it("does not ship paid-product calls to action", async () => {
    const files = (
      await Promise.all(shippedDirectories.map((directory) => collectFiles(directory)))
    ).flat();

    for (const file of files) {
      const content = await readFile(file, "utf8");

      for (const phrase of forbiddenPhrases) {
        expect(content, `${phrase} found in ${file}`).not.toContain(phrase);
      }
    }
  });
});
```

- [ ] **Step 2: Run the policy test**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') test -- tests/content-policy.test.ts
```

Expected: PASS. If it fails, remove the forbidden call-to-action language from shipped UI files while keeping the design documentation unchanged.

- [ ] **Step 3: Implement the third-party license route**

Create `app/licenses/page.tsx`:

```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "第三方许可",
};

export default function LicensesPage() {
  return (
    <main className="page-shell route-page legal-page">
      <p className="eyebrow">开源与许可</p>
      <h1>第三方许可</h1>
      <p>
        CareerDeck 保留旧版原型中使用的第三方许可和声明文件。完整原文保存在
        <code>legacy/static-site/</code> 中。
      </p>
      <p>
        后续引入新的运行时依赖时，需要同步更新第三方声明，并确保许可文本可以在项目中追溯。
      </p>
    </main>
  );
}
```

- [ ] **Step 4: Add license-page styles**

Append to `app/globals.css`:

```css
.legal-page {
  max-width: 840px;
}

.legal-page h1 {
  margin: 0;
  font-size: clamp(38px, 5vw, 58px);
}

.legal-page p {
  color: var(--text-muted);
  line-height: 1.75;
}

.legal-page code {
  padding: 2px 5px;
  border: 1px solid var(--line);
  border-radius: 4px;
  color: var(--text);
  background: var(--surface);
}
```

- [ ] **Step 5: Run lint, type checking, and all tests**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') run typecheck
& (Join-Path $nodeDir 'npm.cmd') run lint
& (Join-Path $nodeDir 'npm.cmd') test
```

Expected: all three commands exit with code `0`.

- [ ] **Step 6: Commit the license route and policy check**

Run:

```powershell
& $git add app\licenses tests\content-policy.test.ts app\globals.css
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'test: enforce free product policy'
```

## Task 10: Add Production Preview Verification

**Files:**
- Create: `scripts/verify-preview.mjs`
- Modify: `package.json`

- [ ] **Step 1: Create the production preview verifier**

Create `scripts/verify-preview.mjs`:

```js
import { spawn } from "node:child_process";
import path from "node:path";

const port = 3210;
const baseUrl = `http://127.0.0.1:${port}`;
const nextCli = path.join(
  process.cwd(),
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

const routes = [
  { path: "/", marker: "免费完成简历，从模板开始" },
  { path: "/templates", marker: "选择适合投递场景的简历结构" },
  { path: "/dashboard", marker: "从清晰的内容结构开始" },
  { path: "/editor/campus-internship", marker: "只读结构预览" },
];

const child = spawn(
  process.execPath,
  [nextCli, "start", "-H", "127.0.0.1", "-p", String(port)],
  {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
  },
);

let stderr = "";
child.stderr.setEncoding("utf8");
child.stderr.on("data", (chunk) => {
  stderr += chunk;
});

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) {
        return;
      }
    } catch {
      // The server is still starting.
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Preview server did not become ready.\n${stderr}`);
}

try {
  await waitForServer();

  for (const route of routes) {
    const response = await fetch(`${baseUrl}${route.path}`);
    const html = await response.text();

    if (!response.ok) {
      throw new Error(`${route.path} returned HTTP ${response.status}`);
    }

    if (!html.includes(route.marker)) {
      throw new Error(`${route.path} is missing marker: ${route.marker}`);
    }
  }

  console.log(`Verified ${routes.length} production routes at ${baseUrl}.`);
} finally {
  child.kill();
}
```

- [ ] **Step 2: Build the production application**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') run build
```

Expected: the Next.js production build completes without route or type errors.

- [ ] **Step 3: Run the preview verifier**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') run verify:preview
```

Expected:

```text
Verified 4 production routes at http://127.0.0.1:3210.
```

- [ ] **Step 4: Perform browser visual verification**

Start the development server on a known port:

```powershell
& (Join-Path $nodeDir 'npm.cmd') run dev -- --hostname 127.0.0.1 --port 3000
```

Before sharing the URL:

1. Confirm `Invoke-WebRequest http://127.0.0.1:3000 -UseBasicParsing` returns HTTP `200`.
2. Open `/`, `/templates`, `/dashboard`, and `/editor/campus-internship` in the browser.
3. Inspect a desktop viewport and a mobile viewport.
4. Confirm navigation, filter buttons, text wrapping, and card grids do not overlap.
5. Read browser console logs and confirm there are no blocking errors.
6. Re-run the HTTP request after browser inspection to confirm the server is still running.

Do not send a preview link if any check fails. Provide screenshots only after the browser-rendered pages have been inspected.

- [ ] **Step 5: Run the full verification command**

Run:

```powershell
& (Join-Path $nodeDir 'npm.cmd') run verify
```

Expected:

- Legacy verification passes.
- TypeScript reports no errors.
- ESLint reports no errors.
- All Vitest tests pass.
- Next.js production build passes.
- Four production routes pass HTTP and marker checks.

- [ ] **Step 6: Commit production verification**

Run:

```powershell
& $git add scripts\verify-preview.mjs package.json package-lock.json
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'test: verify production preview routes'
```

## Task 11: Final Stage-One Audit

**Files:**
- Verify: all files created in Tasks 1-10
- Update: `docs/superpowers/plans/2026-07-11-careerdeck-stage-1-nextjs-migration.md`

- [ ] **Step 1: Confirm Git status contains only expected files**

Run:

```powershell
& $git status --short
```

Expected: no untracked legacy source files remain in the project root and no secret file is staged.

- [ ] **Step 2: Scan the client application for secrets and OpenAI references**

Run:

```powershell
$patterns = 'OPENAI_API_KEY|sk-[A-Za-z0-9_-]{20,}|Authorization:\s*Bearer'
Get-ChildItem app,components,data,lib,public -Recurse -File |
  Select-String -Pattern $patterns
```

Expected: no matches.

- [ ] **Step 3: Confirm routes and stage boundaries**

Run:

```powershell
Get-ChildItem app -Recurse -File | Select-Object -ExpandProperty FullName
```

Expected:

- `/`, `/templates`, `/dashboard`, `/editor/[id]`, `/licenses`, and `not-found` exist.
- `/invite`, `/feedback`, and `/admin` do not exist in stage one.

- [ ] **Step 4: Record implementation completion in this plan**

Change each completed checkbox in this plan from `- [ ]` to `- [x]` as the tasks are completed. Do not mark browser verification complete until the pages have been opened and inspected successfully.

- [ ] **Step 5: Commit the completed plan state**

Run:

```powershell
& $git add docs\superpowers\plans\2026-07-11-careerdeck-stage-1-nextjs-migration.md
& $git -c user.name='CareerDeck Development' -c user.email='careerdeck@local' commit -m 'docs: record stage 1 implementation'
```

- [ ] **Step 6: Report stage-one results**

The completion report must list:

- Files and directories migrated or created.
- Database tables added: none in stage one.
- APIs added: none in stage one.
- How the four student routes were tested.
- How the free-product language policy was tested.
- How preview accessibility was verified.
- Remaining risks: editor functionality, persistence, authentication, invite codes, AI proxy, feedback, admin controls, and production deployment remain in later stages.
