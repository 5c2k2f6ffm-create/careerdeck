# CareerDeck DESIGN.md

Last updated: 2026-07-21

Use this file as the current design brief for regenerating CareerDeck UI in Stitch or another AI design tool. This brief describes the latest Next.js product, not the archived static-site prototype and not the old `NOVA Studio` visual preview.

## Product Summary

CareerDeck is a free, student-first AI resume generation and optimization product. It helps university students choose a resume template, edit structured resume content, preview an A4 resume in real time, save locally, export, polish experience bullets with AI, and compare resume facts against a job description.

The product should feel like a real productivity tool for students preparing internship, campus recruitment, graduate school, research, consulting, finance, product, technology, and life-sciences applications.

## Current Product Surface

Design for the current app, which includes:

- Public home page
- Resume template library
- Student dashboard / "My resumes"
- Resume Studio editor
- A4 resume preview
- AI polishing dialog
- JD match dialog
- AI recruitment review / simulated review state
- Invite-code activation page
- Feedback page and feedback lookup
- Admin login and admin work areas
- AI usage, invite-code, and feedback management surfaces
- Licenses / third-party notices page

Do not design from the archived static site as the source of truth. The current product is the Next.js app under `app/`, `components/`, `features/resume-studio/`, `lib/`, and `data/`.

## Brand Direction

CareerDeck should feel:

- Clear, calm, useful, and trustworthy
- Professional enough for serious job search work
- Friendly enough for university students
- More like a focused resume workspace than a marketing landing page
- Smart and AI-assisted, but never flashy or exaggerated

Avoid:

- Cyberpunk AI styling
- Excessive purple-blue gradients
- Glassmorphism everywhere
- Decorative bento cards with no product value
- Fake metrics, fake testimonials, fake recruiter claims, or fake success rates
- Pricing, membership tiers, paid upgrades, watermarks, payment CTAs, or plan comparison tables

## Visual System

The current UI uses a restrained Apple-like light style. The redesign may improve it, but it should keep the product credible and implementation-friendly.

Recommended direction:

- Background: true white or cool light gray, not warm beige
- Text: strong near-black primary text with readable muted secondary text
- Accent: one confident product accent, used sparingly
- Surfaces: clean panels with 6-8px radius
- Borders: subtle but visible enough for dense editing surfaces
- Shadows: restrained, used mainly for paper preview and elevated dialogs
- Typography: strong Chinese readability, with Inter / SF Pro / Segoe UI / Microsoft YaHei style fallback
- Density: homepage can breathe, editor and admin surfaces should be efficient and scannable

## Required Pages

### 1. Home Page

Goal: immediately communicate that CareerDeck is a free student resume tool with real product capability.

Must include:

- Header nav: CareerDeck, template library, dashboard, invite code, feedback, create resume
- Hero copy direction: "免费完成简历，从模板开始"
- Product preview above the fold, ideally showing Resume Studio, A4 preview, or template selection
- CTA buttons: "进入工作台" and "浏览模板"
- Featured templates section
- Free principles section
- Privacy / local-first data principle section

The first viewport must show the product, not just a slogan. Leave a hint of the next section visible.

### 2. Template Library

Goal: help students quickly choose a suitable resume structure.

Must include:

- Category filters
- Template cards with resume thumbnail, template name, category, status, and scenario
- Clear distinction between live templates and planned templates
- Current live-template framing: five featured usable templates
- Broader planning categories:
  - ATS / general foundation
  - Campus recruitment / academic application
  - Technology / product roles
  - Business / professional industries
  - Design / creative expression
  - Layout structure experiments

Do not make the template library feel like an image gallery only. It should help students decide.

### 3. Dashboard

Goal: a quiet workspace for resumes.

Must include:

- Page title: "我的简历"
- Resume list / card grid
- Create new resume CTA
- Search field or future-ready search area
- Local-first message
- Empty state for no resumes
- Resume card actions: continue editing, export, duplicate or manage when appropriate

The dashboard should feel practical, not decorative.

### 4. Resume Studio

Goal: the most important surface. Design it as a real editor.

Desktop layout:

- Three-column productivity layout
- Left: CareerDeck module sidebar
- Center: structured form editor
- Right: A4 resume preview

Top toolbar should include:

- Back to dashboard
- Resume title
- Save status
- Undo / redo
- Local save
- Theme / appearance
- AI polishing
- JD match
- AI recruitment review
- Export PDF
- Export Word

Left sidebar should include:

- "简历模块"
- "添加模块"
- Module rows with selection state
- Drag handle
- Rename action
- Delete / restore action
- Visibility state

Center editor should include structured fields, not one generic textarea:

- Personal information
- Photo upload and crop
- Name
- Target role / headline
- Age
- Gender
- Political status
- Ethnicity
- Native place
- Marital status
- Years of experience
- Highest education
- Email
- Phone
- WeChat
- Location
- Personal website
- Summary
- Education
- Experience
- Projects
- Skills
- Certificates
- Languages
- Portfolio links
- Custom modules

Field behavior to reflect visually:

- Add entry
- Remove entry
- Add highlight bullet
- Hide/show field in preview
- AI polish a module or field
- Preserve values when hidden

Right preview:

- Fixed A4 page feel
- 210mm x 297mm proportions
- Paper-like white surface
- Clear shadow and edge
- Stable zoom behavior
- Resume content updates from fields
- Empty fields do not render placeholders

Mobile layout:

- Do not force three columns
- Use a segmented or tabbed flow: modules / edit / preview
- Preview can be a separate mode
- Keep export and save actions reachable

### 5. AI Polishing Dialog

Goal: make AI feel helpful, controlled, and fact-safe.

Must include:

- Header: CareerDeck AI
- Original content block
- Optimized draft block
- Model selector if shown
- Loading state
- Error / unavailable / quota state
- CTA: start polishing
- CTA: adopt optimized draft

Critical copy principle:

- Say that AI improves expression based on existing facts
- Do not imply it invents experience
- Do not overwrite user content automatically
- Applying AI output must require user confirmation

### 6. JD Match Dialog

Goal: compare resume facts with a job description.

Must include:

- JD input textarea with character count
- Resume facts context or summary indicator
- Match report area
- Loading and error states
- CTA: start matching

Report sections can include:

- Matching strengths
- Missing facts
- Suggested resume optimization
- Risky wording
- Interview follow-up questions

Do not show fake pass probability, fake hiring probability, or recruiter validation.

### 7. AI Recruitment Review

Use the phrase "AI recruitment review" or "AI 模拟招聘评估". Do not say or imply real human recruiter validation.

Design it as a simulated AI review of the resume against a role, with:

- Strengths
- Concerns
- Fact gaps
- Suggested follow-up questions
- Conservative rewrite guidance

### 8. Invite Code Page

Goal: explain and activate free AI access.

Must include:

- Title direction: "通过邀请码免费使用 AI"
- Invite-code input form
- Activation result state
- Status message
- Explanation that invite codes unlock AI optimization and JD matching
- Link to feedback

The page should be trustworthy and simple, not campaign-like.

### 9. Feedback Page

Goal: students submit issues and check status.

Must include:

- Feedback form
- Feedback type
- Related page
- Contact method
- Problem description
- Submission success state with ticket number
- Lookup / credential reminder
- WeChat contact image if useful

Copy principle:

- Feedback records only what the user submits and necessary handling records
- Do not imply all resume content is stored because of feedback

### 10. Admin Surfaces

Goal: utilitarian internal management UI.

Required admin areas:

- Admin login
- Admin shell / navigation
- Feedback board
- Feedback detail / reply handling
- Invite-code generator
- Invite-code list
- AI usage monitoring
- Settings

Admin UI should be denser and more operational than public pages. Avoid landing-page visuals. Use tables, filters, status chips, small forms, and clear destructive-action states.

## Content Rules

Use these product truths:

- CareerDeck is for university students and early-career candidates
- Core resume editing, local save, templates, and export are free
- AI optimization and JD matching are available through platform-provided access
- Resume content is local-first by default
- Server-side records exist for invite codes, feedback, admin workflows, AI usage, and necessary security records
- AI should be described as assistance, not a guarantee

Do not claim:

- Real human recruiter validation
- Guaranteed interviews
- Guaranteed offers
- Pass rate improvements without measured data
- User count, conversion rate, or performance metrics without real evidence
- Paid plan advantages

## Assets To Reference

Use current assets only when useful:

- `public/wechat-contact.jpg` - feedback/contact QR image

Do not use `public/careerdeck-hero.png` as a design reference. The next UI direction should redesign the home hero and product preview from the latest product requirements instead of inheriting that old image.

Do not use `design-preview.html` as the visual source of truth. It is a historical preview with `NOVA Studio` direction and dark visual styling.

## Stitch Prompt Addendum

If using this file with Stitch, also tell Stitch:

"Please generate a complete, high-fidelity UI redesign for the latest CareerDeck Next.js product. Prioritize the Resume Studio editor, template library, dashboard, AI dialogs, invite-code flow, feedback flow, and admin surfaces. Keep the product factual, local-first, free-core, student-focused, and implementation-ready. Redesign the home hero and product preview from scratch. Do not use `public/careerdeck-hero.png`, the archived static-site, or the NOVA Studio preview as the design source."
