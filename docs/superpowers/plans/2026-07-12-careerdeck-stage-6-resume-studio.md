# CareerDeck Stage 6 Resume Studio Plan

> **For future Codex sessions:** continue this plan before starting unrelated deployment work. Keep Resume Studio isolated under `features/resume-studio` so later AI / skill changes do not break templates, editing, save, import, or export.

**Goal:** turn `/editor/[id]` into a real, modular CareerDeck resume-making workspace while preserving the project rule that templates, editing, saving, and export remain free.

**Architecture:** `/app/editor/[id]/page.tsx` should stay a thin route that resolves the resume id and template, then renders `features/resume-studio`. All editor state, rendering, local JSON persistence, template rendering, AI entry points, and JD-match placeholders belong in focused files under `features/resume-studio`. JD matching must remain behind an isolated adapter/entry point so a later skill can be plugged in without changing the rest of the editor.

**Verification Rule:** before telling the user a URL works, start or reuse the local dev server and verify the page loads in a browser at the exact URL provided.

---

## Phase 6A - Template Cleanup

- Ensure template names, categories, descriptions, and visible labels are clean Chinese UTF-8.
- Keep template data centralized in `features/resume-studio/template-catalog.ts`.
- Template cards must show distinct previews and only live templates should show "使用模板".

## Phase 6B - Independent Resume Studio Module

- Keep all editor-specific logic under `features/resume-studio`.
- Required module files:
  - `types.ts` for shared editor/template types.
  - `template-catalog.ts` for template inventory.
  - `template-preview.tsx` for template-library thumbnails.
  - `resume-renderer.tsx` for printable resume preview.
  - `resume-studio.tsx` for the interactive editor shell.
  - `resume-studio-storage.ts` for local JSON save/import/export helpers.

## Phase 6C - Real Editor Route

- `/editor/[id]` must render the Resume Studio page, not a "阶段 1" placeholder.
- `/editor/new?template=professional` must open the selected template.
- Known demo ids must open; unknown ids must route to `notFound()`.
- The editor should have a quiet JadeAI-like structure: top toolbar, left module list, center editor, right preview.
- Current requested interactions:
  - left module labels are draggable;
  - module order syncs to center editor and right preview;
  - photo shape buttons are clickable and switch between circle and 1-inch photo;
  - the top language state is Chinese.

## Phase 6D - Local Editing, Save, Import, Export

- Implement local editable draft fields and real-time preview updates.
- Implement local save with `localStorage` only for the student's own browser.
- Implement JSON export in-browser without server upload.
- Implement JSON import with basic schema validation and visible status messages.
- Do not add paid features, plans, watermarks, or payment links.

## Phase 6E - AI / Skill Extension Points

- Keep AI optimize and JD matching as isolated entry points.
- The current placeholder may show that `jd_match` is reserved.
- Later integration should call the server AI quota API, not a browser-side OpenAI key.
- Adding a JD skill later must only touch the JD adapter/dock and AI service adapter, not the renderer or save/export logic.

## Phase 6F - QA

- Run focused editor tests first: `vitest run app/editor/editor-page.test.tsx`.
- Run typecheck and lint when code changes are complete.
- Start the local app and verify:
  - `/templates` shows usable live templates.
  - `/editor/new?template=professional` loads.
  - module drag updates editor and preview.
  - photo shape toggles.
  - local save, JSON export, and JSON import work.
  - mobile width has no blocking overflow or inaccessible controls.

## Progress

- Phase 6C/6D completed: `/editor/[id]` renders the real Resume Studio, supports local save, refresh restore, JSON export, JSON import, module dragging, and photo shape switching.
- Phase 6E completed: `jd_match` is isolated under `features/resume-studio/jd-match`, the editor shows it as a reserved/disabled entry, and `/api/ai/resume` rejects reserved JD matching before quota or OpenAI calls.
- Phase 6F completed: focused editor tests, JD adapter tests, AI route tests, typecheck, lint, full test suite, production build, and `verify:preview` passed. Browser QA confirmed `/templates` and `/editor/new?template=professional` open on `http://127.0.0.1:3000`, template selection works, photo shape toggles, module drag syncs editor and preview, local save restores after refresh, and JSON export shows a success state.
- Stage 6 mobile note: CSS breakpoints exist for single-column editor layout below 900px, but the in-app browser viewport override did not produce a reliable 390px screenshot. Keep one real narrow-device visual pass before public launch.

## Current Next Step

Stage 7A deployment readiness is now the active next step:

- Maintain deployment and preflight instructions in `docs/stage-7a-deployment-readiness.md`.
- Keep Resume Studio isolated under `features/resume-studio`.
- Do not start Stage 7B public deployment until the user confirms the cloud platform, database provider, domain preference, and production admin credentials.
