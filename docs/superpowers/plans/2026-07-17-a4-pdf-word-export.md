# A4 PDF And Word Export Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:test-driven-development for each behavior. Execute inline in the current workspace because this is the live site the user is testing and it contains their prior changes.

**Goal:** Make the live preview a fixed A4 document and provide a single export menu with PDF and Word options.

**Architecture:** Keep `ResumeRenderer` as the single source of visible resume content. Use print-specific CSS and `window.print()` for a high-fidelity, selectable-text PDF workflow, while retaining the existing Word-compatible HTML serializer with synchronized typography.

**Tech Stack:** Next.js, React, TypeScript, CSS print media, Vitest, Testing Library, browser print and Blob APIs.

---

### Task 1: Specify the dual export behavior

**Files:**
- Modify: `app/editor/editor-page.test.tsx`

- [ ] Write a test that opens the export menu, verifies both `导出 PDF` and `导出 Word`, confirms PDF calls `window.print()`, and confirms Word still creates an `.doc` Blob.
- [ ] Run the focused test and confirm it fails because the dual export menu and PDF handler do not exist.

### Task 2: Implement the export menu and PDF workflow

**Files:**
- Modify: `features/resume-studio/resume-studio.tsx`
- Modify: `app/globals.css`

- [ ] Add an accessible export menu controlled by a `details` element so the option set is compact and keyboard accessible.
- [ ] Add `handleExportPdf()` that updates the visible status and calls `window.print()`.
- [ ] Add print media rules that hide all editing chrome and print only `.studio-resume-paper` with backgrounds.
- [ ] Run the focused test and confirm it passes.

### Task 3: Lock A4 layout and typography

**Files:**
- Modify: `app/globals.css`
- Modify: `features/resume-studio/word-export.ts`
- Modify: `features/resume-studio/word-export.test.ts`

- [ ] Add failing assertions for fixed A4 sizing, matching margins, font order, line height, and entry page-break protection.
- [ ] Set the preview paper to fixed `210mm` width and `297mm` minimum height, synchronize Word CSS, and add pagination protection.
- [ ] Run the focused tests and confirm they pass.

### Task 4: Verify the rendered workflow

**Files:**
- Verify only.

- [ ] Run all tests, typecheck, lint, and production build.
- [ ] Rebuild and restart the local site at `http://127.0.0.1:3000/`.
- [ ] Use the in-app browser to verify A4 dimensions, fixed typography, dual export options, Word feedback, PDF print invocation, console health, and a narrow viewport.
