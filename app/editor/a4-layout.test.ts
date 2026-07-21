import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

describe("A4 resume preview styles", () => {
  it("does not let compact templates override the A4 page size or margins", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const compactRule = css.match(/\.studio-resume-compact\s*\{([^}]*)\}/)?.[1] ?? "";

    expect(css).toMatch(/\.studio-resume-paper\s*\{[\s\S]*?width:\s*210mm;[\s\S]*?min-width:\s*210mm;[\s\S]*?min-height:\s*297mm;/);
    expect(compactRule).not.toContain("min-height");
    expect(compactRule).not.toContain("padding");
  });

  it("removes editor chrome from the print flow so PDF export prints only the A4 resume", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const printRule = css.match(/@media print\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";

    expect(printRule).toContain(".studio-workbench");
    expect(printRule).toContain("width: 210mm !important");
    expect(printRule).toContain("overflow: visible !important");
    expect(printRule).toMatch(/\.studio-topbar,[\s\S]*?\.studio-sidebar,[\s\S]*?\.studio-editor-panel,[\s\S]*?display:\s*none !important;/);
  });
  it("wraps long resume content inside the A4 paper instead of overflowing horizontally", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const paperRule = css.match(/\.studio-resume-paper\s*\{([^}]*)\}/)?.[1] ?? "";
    const inkHeaderRule = css.match(/\.studio-resume-ink \.studio-resume-header\s*\{([^}]*)\}/)?.[1] ?? "";
    const paperChildrenRule = css.match(/\.studio-resume-paper,\s*\.studio-resume-paper \*\s*\{([^}]*)\}/)?.[1] ?? "";
    const textRule = css.match(/\.studio-resume-paper p,[\s\S]*?\.studio-resume-entry span\s*\{([^}]*)\}/)?.[1] ?? "";
    const entryRowRule = css.match(/\.studio-resume-entry > div\s*\{([^}]*)\}/)?.[1] ?? "";
    const entryTitleRule = css.match(/\.studio-resume-entry > div strong\s*\{([^}]*)\}/)?.[1] ?? "";
    const gridChildRule = css.match(/\.studio-resume-sidebar > \*,\s*\.studio-resume-two-column > \*\s*\{([^}]*)\}/)?.[1] ?? "";

    expect(paperRule).toContain("overflow-x: clip");
    expect(paperRule).toContain("overflow-wrap: anywhere");
    expect(inkHeaderRule).toContain("inline-size: calc(100% + (var(--resume-page-margin, 16mm) * 2))");
    expect(inkHeaderRule).toContain("max-inline-size: calc(100% + (var(--resume-page-margin, 16mm) * 2))");
    expect(paperChildrenRule).toContain("max-width: 100%");
    expect(paperChildrenRule).toContain("min-width: 0");
    expect(textRule).toContain("white-space: normal");
    expect(textRule).toContain("word-break: break-word");
    expect(entryRowRule).toContain("max-width: 100%");
    expect(entryTitleRule).toContain("flex: 1 1 auto");
    expect(entryTitleRule).toContain("max-width: 100%");
    expect(gridChildRule).toContain("min-width: 0");
  });
});
