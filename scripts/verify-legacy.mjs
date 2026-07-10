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
