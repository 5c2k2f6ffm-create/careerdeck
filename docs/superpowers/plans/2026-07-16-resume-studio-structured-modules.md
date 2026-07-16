# Resume Studio Structured Modules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a functional three-column resume editor with structured fields, real module management, reusable multi-entry forms, field-level preview visibility, local photo cropping, and confirm-before-apply AI polishing.

**Architecture:** A canonical `ResumeStudioState` owns module order, titles, active state, visibility, structured field values, field visibility, and photo data. Pure transition helpers update this state and are shared by the left sidebar, center editors, persistence layer, and right renderer. UI responsibilities are split into a module sidebar, shared module shell, structured editors, photo crop dialog, AI comparison dialog, and preview renderer.

**Tech Stack:** Next.js, React, TypeScript, Vitest, Testing Library, Zod, localStorage, Canvas, `react-easy-crop`, existing `/api/ai/resume` endpoint.

---

## File Structure

- Create `features/resume-studio/resume-studio-state.ts`: canonical state, defaults, transitions, field visibility, and version 1 migration.
- Create `features/resume-studio/resume-studio-state.test.ts`: pure state behavior and migration coverage.
- Create `features/resume-studio/module-sidebar.tsx`: select, rename, delete, restore, and drag controls.
- Create `features/resume-studio/module-shell.tsx`: shared AI, visibility, rename, and delete header.
- Create `features/resume-studio/editors/profile-editor.tsx`: photo and personal-information controls.
- Create `features/resume-studio/editors/entry-list-editor.tsx`: reusable education, experience, project, skills, and custom entry controls.
- Create `features/resume-studio/photo-crop-dialog.tsx`: crop/zoom UI and canvas output.
- Create `features/resume-studio/ai-polish-dialog.tsx`: API request, comparison, error state, and explicit apply.
- Modify `features/resume-studio/types.ts`: structured types.
- Modify `features/resume-studio/sample-draft.ts`: structured sample state.
- Modify `features/resume-studio/resume-studio-storage.ts`: version 2 snapshots and migration.
- Modify `features/resume-studio/resume-renderer.tsx`: conditional field mapping with no placeholders.
- Modify `features/resume-studio/resume-studio.tsx`: compose the extracted state and components.
- Modify `app/editor/editor-page.test.tsx`: end-user editor interactions.
- Modify `app/globals.css`: stable three-column, module, field-action, dialog, and preview styles.
- Modify `package.json` and `package-lock.json`: add `react-easy-crop`.

### Task 1: Canonical Structured State

**Files:**
- Modify: `features/resume-studio/types.ts`
- Create: `features/resume-studio/resume-studio-state.ts`
- Create: `features/resume-studio/resume-studio-state.test.ts`

- [ ] **Step 1: Write failing state tests**

Cover rename, delete/restore with retained content, reordering, entry append/remove, field visibility, and empty-entry detection:

```ts
it("hides a populated GPA without deleting its value", () => {
  const state = createInitialResumeStudioState("professional");
  const next = setFieldVisibility(state, "education", state.education[0].id, "gpa", false);

  expect(next.education[0].gpa.value).toBe("3.7 / 4.0");
  expect(next.education[0].gpa.visible).toBe(false);
});

it("moves deleted modules to addable modules and restores their content", () => {
  const state = renameModule(createInitialResumeStudioState(), "education", "学习经历");
  const deleted = deleteModule(state, "education");
  const restored = restoreModule(deleted, "education");

  expect(restored.modules.find((item) => item.id === "education")).toMatchObject({
    active: true,
    title: "学习经历",
  });
  expect(restored.education[0].school.value).toBeTruthy();
});
```

- [ ] **Step 2: Run tests and verify the RED state**

Run: `npm test -- features/resume-studio/resume-studio-state.test.ts`

Expected: FAIL because state helpers and structured field types do not exist.

- [ ] **Step 3: Define structured types and minimal pure transitions**

Use explicit field wrappers and module instances:

```ts
export type ResumeField<T = string> = { value: T; visible: boolean };

export type ResumeModuleInstance = {
  id: ResumeStudioSectionId;
  title: string;
  active: boolean;
  visible: boolean;
};

export type ResumeEducationEntry = {
  id: string;
  school: ResumeField;
  degree: ResumeField;
  major: ResumeField;
  gpa: ResumeField;
  startMonth: ResumeField;
  endMonth: ResumeField;
  highlights: Array<{ id: string; value: string; visible: boolean }>;
};
```

Implement immutable `renameModule`, `deleteModule`, `restoreModule`, `reorderModule`, `appendEntry`, `removeEntry`, `setFieldValue`, and `setFieldVisibility` functions.

- [ ] **Step 4: Run state tests and verify GREEN**

Run: `npm test -- features/resume-studio/resume-studio-state.test.ts`

Expected: PASS with all state transition tests green.

- [ ] **Step 5: Commit canonical state**

```bash
git add features/resume-studio/types.ts features/resume-studio/resume-studio-state.ts features/resume-studio/resume-studio-state.test.ts
git commit -m "feat: add structured resume studio state"
```

### Task 2: Version 2 Persistence And Migration

**Files:**
- Modify: `features/resume-studio/resume-studio-storage.ts`
- Create: `features/resume-studio/resume-studio-storage.test.ts`
- Modify: `features/resume-studio/sample-draft.ts`

- [ ] **Step 1: Write failing persistence tests**

```ts
it("migrates version 1 education text without losing the original content", () => {
  const snapshot = parseResumeStudioSnapshot(JSON.stringify(versionOneFixture));
  expect(snapshot?.version).toBe(2);
  expect(snapshot?.state.education[0].school.value).toContain("某某大学");
});

it("round trips titles, field visibility, entries, and photo crop", () => {
  const serialized = serializeResumeStudioSnapshot(structuredState);
  expect(parseResumeStudioSnapshot(serialized)).toEqual(expect.objectContaining({
    version: 2,
    state: structuredState,
  }));
});
```

- [ ] **Step 2: Run persistence tests and verify RED**

Run: `npm test -- features/resume-studio/resume-studio-storage.test.ts`

Expected: FAIL because only snapshot version 1 is supported.

- [ ] **Step 3: Implement version 2 validation and migration**

Add a `ResumeStudioSnapshotV2` containing `state: ResumeStudioState`. When parsing version 1, split only values that can be recovered safely; preserve unsplittable legacy text in the first relevant description/highlight instead of dropping it.

- [ ] **Step 4: Run persistence tests and verify GREEN**

Run: `npm test -- features/resume-studio/resume-studio-storage.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit persistence migration**

```bash
git add features/resume-studio/resume-studio-storage.ts features/resume-studio/resume-studio-storage.test.ts features/resume-studio/sample-draft.ts
git commit -m "feat: migrate resume studio snapshots"
```

### Task 3: Sidebar Module Management

**Files:**
- Create: `features/resume-studio/module-sidebar.tsx`
- Create: `features/resume-studio/module-sidebar.test.tsx`
- Modify: `features/resume-studio/resume-studio.tsx`

- [ ] **Step 1: Write failing sidebar interaction tests**

Test that selecting a row changes the current module, rename commits a real title, delete moves the module to `添加模块`, leading `+` restores it, and dragging from the three-dot handle invokes reorder.

```tsx
fireEvent.click(screen.getByRole("button", { name: "重命名 教育背景" }));
fireEvent.change(screen.getByLabelText("模块名称"), { target: { value: "学习经历" } });
fireEvent.click(screen.getByRole("button", { name: "保存模块名称" }));
expect(screen.getByRole("button", { name: "选择学习经历" })).toBeInTheDocument();
```

- [ ] **Step 2: Run sidebar tests and verify RED**

Run: `npm test -- features/resume-studio/module-sidebar.test.tsx`

Expected: FAIL because `ModuleSidebar` does not exist.

- [ ] **Step 3: Implement accessible sidebar controls**

Render active and inactive lists from state. Make only the drag handle initiate dragging. Give icon controls explicit accessible names such as `重命名 教育背景`, `删除 教育背景`, and `添加 教育背景`.

- [ ] **Step 4: Run sidebar tests and verify GREEN**

Run: `npm test -- features/resume-studio/module-sidebar.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit sidebar behavior**

```bash
git add features/resume-studio/module-sidebar.tsx features/resume-studio/module-sidebar.test.tsx features/resume-studio/resume-studio.tsx
git commit -m "feat: add interactive resume module sidebar"
```

### Task 4: Preview Field Mapping And Visibility

**Files:**
- Modify: `features/resume-studio/resume-renderer.tsx`
- Create: `features/resume-studio/resume-renderer.test.tsx`

- [ ] **Step 1: Write failing preview tests**

```tsx
it("renders every populated visible education field and no empty placeholders", () => {
  render(<ResumeRenderer state={stateWithEducation} template={template} />);
  expect(screen.getByText("药物分析")).toBeInTheDocument();
  expect(screen.getByText("GPA 3.2 / 4.0")).toBeInTheDocument();
  expect(screen.getByText("2023.02–2027.07")).toBeInTheDocument();
  expect(screen.queryByText(/未填写/)).not.toBeInTheDocument();
});

it("omits hidden GPA while retaining other education fields", () => {
  render(<ResumeRenderer state={stateWithHiddenGpa} template={template} />);
  expect(screen.queryByText(/GPA/)).not.toBeInTheDocument();
  expect(screen.getByText("药物分析")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run renderer tests and verify RED**

Run: `npm test -- features/resume-studio/resume-renderer.test.tsx`

Expected: FAIL because the renderer still consumes coarse legacy strings.

- [ ] **Step 3: Implement conditional one-to-one mappings**

Create small formatting helpers that return `null` for hidden or empty fields. Join only present date values and metadata. Filter entirely empty entries before rendering. Do not synthesize `未填写` text.

- [ ] **Step 4: Run renderer tests and verify GREEN**

Run: `npm test -- features/resume-studio/resume-renderer.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit renderer mapping**

```bash
git add features/resume-studio/resume-renderer.tsx features/resume-studio/resume-renderer.test.tsx
git commit -m "feat: map structured fields to resume preview"
```

### Task 5: Structured Editors And Real Entry Addition

**Files:**
- Create: `features/resume-studio/module-shell.tsx`
- Create: `features/resume-studio/editors/profile-editor.tsx`
- Create: `features/resume-studio/editors/entry-list-editor.tsx`
- Create: `features/resume-studio/editors/entry-list-editor.test.tsx`
- Modify: `features/resume-studio/resume-studio.tsx`

- [ ] **Step 1: Write failing editor tests**

Test one control per profile field, field visibility toggles, real education/project entry addition, highlight addition/removal, and real-time preview updates.

```tsx
fireEvent.click(screen.getByRole("button", { name: "添加教育经历" }));
expect(screen.getAllByText(/教育条目/)).toHaveLength(2);
fireEvent.change(screen.getAllByLabelText("专业")[1], { target: { value: "药物分析" } });
expect(screen.getByLabelText("简历实时预览")).toHaveTextContent("药物分析");
```

- [ ] **Step 2: Run editor tests and verify RED**

Run: `npm test -- features/resume-studio/editors/entry-list-editor.test.tsx app/editor/editor-page.test.tsx`

Expected: FAIL because the structured editors are not wired.

- [ ] **Step 3: Implement profile and reusable entry editors**

Render separate controls for every confirmed field. Put eye controls beside optional fixed field labels. Use `×` only for entries and repeatable highlights. Append complete empty entries through the state helper when an add button is clicked.

- [ ] **Step 4: Run focused editor tests and verify GREEN**

Run: `npm test -- features/resume-studio/editors/entry-list-editor.test.tsx app/editor/editor-page.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit structured editors**

```bash
git add features/resume-studio/module-shell.tsx features/resume-studio/editors features/resume-studio/resume-studio.tsx app/editor/editor-page.test.tsx
git commit -m "feat: add structured resume editors"
```

### Task 6: Photo Upload And Cropping

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `features/resume-studio/photo-crop-dialog.tsx`
- Create: `features/resume-studio/photo-crop-dialog.test.tsx`
- Modify: `features/resume-studio/editors/profile-editor.tsx`

- [ ] **Step 1: Add the crop dependency**

Run: `npm install react-easy-crop`

Expected: `react-easy-crop` appears in dependencies and lockfile.

- [ ] **Step 2: Write failing crop workflow tests**

Test file-type validation, opening the dialog, circle/one-inch aspect selection, cancel preserving the prior photo, and confirm emitting a cropped data URL.

- [ ] **Step 3: Run crop tests and verify RED**

Run: `npm test -- features/resume-studio/photo-crop-dialog.test.tsx`

Expected: FAIL because the dialog does not exist.

- [ ] **Step 4: Implement crop UI and canvas output**

Use `react-easy-crop` for drag/zoom coordinates. Draw the confirmed crop to a bounded canvas and emit a compressed JPEG or PNG data URL. Reject non-image files and files above the configured size before opening the dialog.

- [ ] **Step 5: Run crop tests and verify GREEN**

Run: `npm test -- features/resume-studio/photo-crop-dialog.test.tsx app/editor/editor-page.test.tsx`

Expected: PASS.

- [ ] **Step 6: Commit photo workflow**

```bash
git add package.json package-lock.json features/resume-studio/photo-crop-dialog.tsx features/resume-studio/photo-crop-dialog.test.tsx features/resume-studio/editors/profile-editor.tsx
git commit -m "feat: add local resume photo cropping"
```

### Task 7: Confirm-Before-Apply AI Polishing

**Files:**
- Create: `features/resume-studio/ai-polish-dialog.tsx`
- Create: `features/resume-studio/ai-polish-dialog.test.tsx`
- Modify: `features/resume-studio/module-shell.tsx`
- Modify: `features/resume-studio/resume-studio.tsx`

- [ ] **Step 1: Write failing AI comparison tests**

Mock only the network boundary. Assert that successful output appears beside the original, cancel leaves state unchanged, apply updates state, and `503`, `403`, and `502` messages remain user-readable.

- [ ] **Step 2: Run AI tests and verify RED**

Run: `npm test -- features/resume-studio/ai-polish-dialog.test.tsx`

Expected: FAIL because the dialog does not exist.

- [ ] **Step 3: Implement the existing API integration**

POST `{ feature: "experience_rewrite", input, resumeId }` to `/api/ai/resume`. Keep the original and returned result in dialog-local state. Call `onApply(result)` only from the explicit `采用优化稿` button.

- [ ] **Step 4: Run AI tests and verify GREEN**

Run: `npm test -- features/resume-studio/ai-polish-dialog.test.tsx app/api/ai/resume/route.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit AI polishing**

```bash
git add features/resume-studio/ai-polish-dialog.tsx features/resume-studio/ai-polish-dialog.test.tsx features/resume-studio/module-shell.tsx features/resume-studio/resume-studio.tsx
git commit -m "feat: add confirmable AI resume polishing"
```

### Task 8: Styling And Responsive Integration

**Files:**
- Modify: `app/globals.css`
- Modify: `features/resume-studio/resume-studio.tsx`
- Modify: `app/editor/editor-page.test.tsx`

- [ ] **Step 1: Add layout regression assertions**

Assert stable class names and accessible labels for the sidebar, structured grid, preview, dialogs, field visibility controls, and icon actions.

- [ ] **Step 2: Run editor tests and verify RED**

Run: `npm test -- app/editor/editor-page.test.tsx`

Expected: FAIL on the new layout contract.

- [ ] **Step 3: Implement the final visual system**

Keep the three-column desktop layout. Use two-column field grids in center cards, one-column controls on narrow screens, stable icon-button dimensions, visible focus states, non-overlapping dialogs, and a preview paper that scrolls independently.

- [ ] **Step 4: Run editor tests and verify GREEN**

Run: `npm test -- app/editor/editor-page.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit styling integration**

```bash
git add app/globals.css features/resume-studio/resume-studio.tsx app/editor/editor-page.test.tsx
git commit -m "feat: polish structured resume studio layout"
```

### Task 9: Full Verification And Browser QA

**Files:**
- Modify only files required by failures found in this task.

- [ ] **Step 1: Run focused feature tests**

Run: `npm test -- features/resume-studio app/editor/editor-page.test.tsx app/api/ai/resume/route.test.ts`

Expected: all focused tests pass.

- [ ] **Step 2: Run static checks and full test suite**

Run: `npm run typecheck`

Run: `npm run lint`

Run: `npm test`

Expected: all commands exit 0 with no relevant warnings.

- [ ] **Step 3: Run the production build**

Run: `npm run build`

Expected: production build exits 0.

- [ ] **Step 4: Run rendered browser validation**

Start the app at `http://127.0.0.1:3000` and verify desktop plus mobile:

- select each module and confirm the correct center form
- rename, delete, restore, and drag modules
- add and remove education/project entries and highlights
- fill school, major, degree, GPA, and months and confirm every value appears
- hide GPA and confirm only GPA disappears while the value remains
- confirm no `未填写` placeholders render
- upload, crop, switch shape, cancel, and confirm a photo
- exercise AI unavailable and comparison/apply states
- save, reload, export, and import
- check console errors, framework overlays, clipping, overlap, and text overflow

- [ ] **Step 5: Run the repository verification command**

Run: `npm run verify`

Expected: legacy verification, typecheck, lint, tests, build, and preview verification all exit 0.

- [ ] **Step 6: Commit verification fixes if any**

```bash
git add <only-files-changed-to-fix-verification>
git commit -m "fix: complete resume studio verification"
```
