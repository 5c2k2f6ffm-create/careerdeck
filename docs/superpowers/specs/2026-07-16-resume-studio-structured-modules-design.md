# CareerDeck Resume Studio Structured Modules Design

## Objective

Upgrade Resume Studio from a mostly demonstrative editor into a functional, local-first resume builder. The editor must preserve the three-column layout while making the left module list, center forms, and right preview operate from the same state.

## Confirmed Layout

- Keep the left `CareerDeck` module sidebar.
- The left sidebar contains `简历模块` and `添加模块` groups.
- Selecting a resume module displays that module's real form in the center panel.
- The right panel renders the current resume in real time.
- Desktop retains three columns. Narrow screens stack the editor and preview without hiding controls.

## Shared Module Model

Every module uses a shared module shell with:

- stable internal `id` and `type`
- user-editable display title
- visible/hidden state
- active/deleted state
- ordering position
- module-specific data or entries

The module title bar provides:

- AI polishing
- preview visibility toggle
- rename
- delete

The left module row provides:

- a three-dot drag handle
- module selection
- rename shortcut
- delete shortcut

Renaming updates the left row, center card title, and right preview section title. It does not change the stable internal module type.

## Module Lifecycle

- Deleting a module removes it from the center workflow and right preview.
- Deleted modules move to `添加模块` with their current content retained.
- Clicking the leading `+` restores the module to `简历模块` and selects it.
- Restored modules keep their custom title and existing content.
- Dragging starts only from the three-dot handle.
- Dropping a module updates the left list and right preview order from the same module array.

## Structured Fields

The center panel must render real, individually editable controls. It must never use a generic textarea containing a description of the fields that should exist.

### Personal Information

- clickable photo upload
- circle and one-inch photo shapes
- crop dialog with drag and zoom
- name
- target role
- age
- gender
- political status
- ethnicity
- native place
- marital status
- years of experience
- highest education
- email
- phone
- WeChat
- location
- personal website

The cropped photo remains local to the browser and appears immediately in the right preview.

### Education

Each education entry contains:

- school
- degree
- major
- GPA
- start month
- end month
- zero or more highlights

`添加教育经历` appends a complete empty education form. Entries and highlights can be removed independently.

### Project Experience

Each project entry contains:

- project name
- start month
- end month
- project description
- zero or more highlights

Do not add personal website or technology stack fields to project entries. `添加项目经历` appends a complete empty project form.

### Other Multi-Entry Modules

Practical experience, skills/certificates, qualification certificates, language ability, portfolio links, and custom modules use the same reusable entry-list mechanism where appropriate. The mechanism must support append, remove, numbering, and real-time preview updates.

## Field-Level Preview Mapping

Each editable value maps independently to the preview. Preview rendering must not rely on one coarse concatenated string.

For an education entry:

- school maps to the institution line
- major maps to the study subject
- degree maps to the degree label
- start and end months map to the date range
- GPA maps to its own optional metadata line
- each highlight maps to one bullet

The same rule applies to every module: one field value has one explicit preview destination.

Empty values are omitted. The preview must never display generated placeholders such as `未填写学校` or `未填写专业`. An entirely empty entry is omitted from the preview.

## Field Visibility

Optional fixed fields expose a small eye control beside the field label.

- Hiding a field preserves its value in the editor.
- Hidden fields are omitted from the preview.
- Showing the field restores it immediately without re-entry.
- The control must indicate whether the field is currently visible or hidden.

The remove `×` action is reserved for repeatable content such as highlights and entries. Fixed schema fields such as school or GPA are cleared or hidden, not structurally deleted.

## AI Polishing

AI buttons call the existing server-side `/api/ai/resume` route and never expose provider credentials to the browser.

- Send the selected module or entry content with the appropriate resume AI feature.
- Show loading, unavailable, quota, and failure states.
- Present original and polished text side by side.
- Never overwrite user content automatically.
- Apply the result only after the user confirms.

## State And Persistence

- Use one canonical editor state for sidebar, forms, and preview.
- Extend the local snapshot format to store module titles, order, active state, visibility, structured entries, field visibility, photo crop result, and photo shape.
- Migrate existing version 1 snapshots into the new structure instead of discarding them.
- JSON import and export use the new snapshot while retaining version validation.
- Resume content and photos remain local unless the user explicitly invokes a server AI action.

## Error Handling

- Reject unsupported image types and oversized uploads with a visible message.
- Do not replace the current photo until cropping is confirmed.
- Prevent accidental deletion of the last entry without allowing recovery through a new empty entry.
- Invalid imported JSON must not replace current editor state.
- AI failures must preserve the original content and show a specific user-facing status.

## Testing

Automated tests must cover:

- selecting a left module changes the center form
- renaming synchronizes all three surfaces
- deleting and restoring a module preserves its content
- dragging from the handle changes module and preview order
- `+` in `添加模块` restores the selected module
- adding and removing entries changes the form and preview
- every education field maps to the expected preview content
- empty fields and empty entries do not render placeholders
- field visibility hides and restores preview content without losing the value
- photo upload opens cropping and confirmed crops reach the preview
- local save, restore, import, export, and version 1 migration
- AI comparison applies content only after confirmation

Run focused tests first, followed by type checking, linting, the full test suite, production build, and rendered browser validation on desktop and mobile.

## Out Of Scope

- Server-side resume or photo storage
- Collaborative editing
- PDF export changes beyond ensuring the preview remains renderable
- Project personal website and technology stack fields
- JD matching behavior beyond preserving the existing reserved integration
