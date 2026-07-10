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

if (rows.length !== 50) {
  throw new Error(
    `Expected 50 legacy resume templates, but found ${rows.length}.`,
  );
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
