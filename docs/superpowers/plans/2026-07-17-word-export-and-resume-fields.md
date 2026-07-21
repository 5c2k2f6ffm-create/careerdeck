# Word Export And Resume Fields Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:test-driven-development while implementing each behavior. This plan is executed in the current workspace because the user explicitly requested changes to the currently tested site and the worktree contains prior in-progress UI changes that must be preserved.

**Goal:** Add a real browser-side Word export and align the editor and live preview with the previously approved resume-field requirements.

**Architecture:** Build a pure TypeScript Word-compatible HTML serializer that consumes `ResumeStudioState`, then download its output as an editable `.doc` Blob from the existing toolbar. Keep preview rendering and export formatting driven by the same visibility rules, and migrate saved skill entries from the previous `level/date` shape to the new `supplement` shape.

**Tech Stack:** Next.js, React, TypeScript, Vitest, Testing Library, browser Blob/download APIs.

---

### Task 1: Define Word export behavior with tests

**Files:**
- Create: `features/resume-studio/word-export.test.ts`
- Create: `features/resume-studio/word-export.ts`

- [ ] Write tests that require an editable Word HTML document, escaped user content, active/visible module ordering, bold job title, date alignment, supplement bullets, and skill output formatted as `名称：补充`.
- [ ] Run the focused test and confirm it fails because the exporter does not exist.
- [ ] Implement the smallest serializer that passes those requirements without adding a dependency.
- [ ] Run the focused test and confirm it passes.

### Task 2: Replace JSON controls with Word export

**Files:**
- Modify: `features/resume-studio/resume-studio.tsx`
- Modify: `app/editor/editor-page.test.tsx`

- [ ] Change the editor test to require `导出 Word`, a `.doc` download, and the absence of JSON import/export controls.
- [ ] Run the editor test and confirm the old toolbar fails the new assertions.
- [ ] Connect `导出 Word` to the Word serializer and Blob download, remove visible JSON controls, and report `Word 已导出`.
- [ ] Run the editor test and confirm it passes.

### Task 3: Simplify skills and align preview labels

**Files:**
- Modify: `features/resume-studio/types.ts`
- Modify: `features/resume-studio/resume-studio-state.ts`
- Modify: `features/resume-studio/resume-studio-storage.ts`
- Modify: `features/resume-studio/resume-studio.tsx`
- Modify: `features/resume-studio/resume-renderer.tsx`
- Modify: `features/resume-studio/structured-editor.test.tsx`
- Modify: `features/resume-studio/resume-renderer.test.tsx`
- Modify: `features/resume-studio/resume-studio-storage.test.ts`
- Modify: `app/globals.css`

- [ ] Add failing tests for `技能或证书名称 + 补充`, old-save migration, `名称：补充` preview output, bold job-title class, and all visible `亮点` labels renamed to `补充`.
- [ ] Run the focused tests and confirm the failures match the missing behavior.
- [ ] Replace skill `level/date` fields with `supplement`, migrate old snapshots, update AI input and editor controls, update preview text, and style the headline as bold.
- [ ] Run the focused tests and confirm they pass.

### Task 4: Verify the complete user flow

**Files:**
- Verify only; no planned production edits.

- [ ] Run the full unit test suite, typecheck, lint, and production build.
- [ ] Start or refresh the current local site.
- [ ] In the in-app browser, verify page identity, meaningful content, no framework overlay, console health, bold position, renamed fields, skill supplement preview, and the `导出 Word` interaction.
- [ ] Confirm the downloaded file is named with `.doc` and contains the expected editable resume content.
