---
name: career-deck-resume-optimizer
description: Use when planning or improving CareerDeck-style student resume products, AI resume polishing prompts, DeepSeek-powered resume workflows, fact-locked content generation, campus recruitment templates, pharmacy student resume templates, or recruiter validation tests.
---

# CareerDeck Resume Optimizer

## Overview

Use this skill to guide CareerDeck's resume product direction: build trustworthy AI polishing, a small set of validated templates, and a reviewer-tested workflow for Chinese students, including pharmacy students.

Before producing strategy, prompts, product requirements, or template recommendations, read `references/goal-plan.md`.

## Operating Rules

- Treat user-provided facts as the only source of truth. Do not invent grades, internships, awards, metrics, skills, publications, or certificates.
- If a result needs stronger evidence, ask for missing facts or mark the item as "待确认".
- Prefer "fact locking + structured rewriting + interview challenge questions" over free-form beautification.
- Assume the current API model is platform-provided by the product owner. Design later migration so users can bring their own API key.
- Keep the launch template library small and high quality. Use 7 launch templates unless the user requests a different scope.
- Include a dedicated pharmacy / medicine / life sciences template because the earlier 6 general templates do not fully cover pharmacy students.
- When discussing "blind testing", be precise: Codex can design the blind test packet and scoring method; real blind review requires external reviewers or users provided by the human operator.

## Default Workflow

1. Identify the target student group, job direction, and resume language.
2. Lock facts into structured fields before rewriting.
3. Select the closest validated template from the template set.
4. Polish with conservative, evidence-bound language.
5. Generate interview follow-up questions for any strengthened claim.
6. Run or prepare validation using the blind-test rubric in `references/goal-plan.md`.

## Output Standards

- Give concrete product changes, not generic advice.
- Separate "can implement now" from "needs external reviewer / user data".
- Flag risks in AI-generated resumes: unverifiable claims, over-polished language, fake metrics, bloated skill stacks, and template mismatch.
- For pharmacy students, emphasize internships, lab skills, GMP/GSP awareness, clinical/pharmacy practice, research methods, compliance, and role-specific evidence.
