# CareerDeck AI Provider Adapter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make CareerDeck's server-side AI call configurable so DeepSeek, Qwen, an authorized compatible gateway, and OpenAI can use the same quota-controlled route.

**Architecture:** Keep the existing `/api/ai/resume` route, invite validation, pending usage records, success-only deduction, and response validation unchanged. Move provider selection, base URL selection, server-only API key lookup, and request construction into `lib/ai/ai-provider.ts`. Provider configuration is environment-only; no browser code receives credentials.

**Tech Stack:** Next.js Route Handlers, TypeScript, Vitest, native `fetch`, OpenAI-compatible Chat Completions payloads.

---

### Task 1: Lock provider configuration behavior with tests

**Files:**
- Create: `lib/ai/ai-provider.test.ts`
- Test: `lib/ai/ai-provider.test.ts`

- [ ] **Step 1: Write failing tests**

Cover these behaviors:

```ts
it("uses the DeepSeek compatible endpoint when configured", () => {
  expect(getAiSettings({
    CAREERDECK_AI_PROVIDER: "deepseek",
    CAREERDECK_AI_API_KEY: "server-secret",
    CAREERDECK_AI_MODEL: "deepseek-chat",
  })).toMatchObject({
    provider: "deepseek",
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-chat",
    apiKeyConfigured: true,
  });
});

it("uses the Qwen compatible endpoint when configured", () => {
  expect(getAiSettings({
    CAREERDECK_AI_PROVIDER: "qwen",
    CAREERDECK_AI_API_KEY: "server-secret",
  })).toMatchObject({
    provider: "qwen",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    apiKeyConfigured: true,
  });
});

it("does not consider an empty key configured", () => {
  expect(getAiSettings({ CAREERDECK_AI_API_KEY: "  " }).apiKeyConfigured).toBe(false);
});

it("sends the API request to the configured provider and never returns the key", async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    choices: [{ message: { content: "优化结果" } }],
    usage: { prompt_tokens: 4, completion_tokens: 6 },
  }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);

  const result = await callCareerDeckAi({
    feature: "experience_rewrite",
    input: "实践经历",
    model: "deepseek-chat",
    maxOutputTokens: 100,
    timeoutMs: 5000,
    baseUrl: "https://api.deepseek.com",
    apiKey: "server-secret",
  });

  expect(fetchMock).toHaveBeenCalledWith(
    "https://api.deepseek.com/chat/completions",
    expect.objectContaining({
      headers: expect.objectContaining({ Authorization: "Bearer server-secret" }),
    }),
  );
  expect(result).toMatchObject({ text: "优化结果", inputTokens: 4, outputTokens: 6 });
  expect(JSON.stringify(result)).not.toContain("server-secret");
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run:

```powershell
npm test -- lib/ai/ai-provider.test.ts
```

Expected: FAIL because the provider configuration and `callCareerDeckAi` API do not exist yet.

### Task 2: Implement the server-side provider adapter

**Files:**
- Modify: `lib/ai/ai-provider.ts`
- Test: `lib/ai/ai-provider.test.ts`

- [ ] **Step 1: Implement minimal provider settings**

Add provider values `disabled`, `openai`, `deepseek`, `qwen`, and `custom`. Resolve endpoints from provider presets, allow `CAREERDECK_AI_BASE_URL` to override the preset, and read the generic `CAREERDECK_AI_API_KEY` with backward-compatible fallback to `OPENAI_API_KEY`.

Expose only `apiKeyConfigured: boolean` in settings. Never expose the actual key through a returned object, route response, log, or error.

- [ ] **Step 2: Implement the compatible Chat Completions request**

Create `callCareerDeckAi` with the existing timeout, input prompt, output token limit, and usage-token parsing. Normalize trailing slashes before appending `/chat/completions`; reject missing/blank provider keys before calling `fetch`.

- [ ] **Step 3: Run the focused test and verify it passes**

Run:

```powershell
npm test -- lib/ai/ai-provider.test.ts
```

Expected: PASS.

### Task 3: Connect the adapter without changing quota behavior

**Files:**
- Modify: `app/api/ai/resume/route.ts`
- Modify: `app/api/ai/resume/route.test.ts`
- Modify: `app/admin/settings/page.tsx`
- Modify: `lib/admin/admin-auth.ts`

- [ ] **Step 1: Update the AI route import and call**

Pass the resolved `baseUrl` and server-side key into `callCareerDeckAi`. Keep the existing order: validate student and invite, create pending record, call provider, validate returned text, commit one success use, then return the latest quota.

- [ ] **Step 2: Add route regression coverage**

Update route mocks to mock `callCareerDeckAi`, assert provider failures still produce failed usage records without deduction, and assert no API key or Authorization header appears in the response body.

- [ ] **Step 3: Show provider status in owner settings**

Replace the OpenAI-only status label with a generic AI provider status. Display provider name, whether a server-side key is configured, model, and token limit; never display the key or base URL credentials.

- [ ] **Step 4: Run the affected tests**

Run:

```powershell
npm test -- lib/ai/ai-provider.test.ts app/api/ai/resume/route.test.ts
```

Expected: PASS.

### Task 4: Update deployment configuration and documentation

**Files:**
- Modify: `.env.example`
- Modify: `docs/stage-7b-public-deployment.md`
- Modify: `docs/stage-7a-deployment-readiness.md`

- [ ] **Step 1: Document provider presets**

Add these server-only examples without real secrets:

```text
CAREERDECK_AI_PROVIDER=deepseek
CAREERDECK_AI_API_KEY=
CAREERDECK_AI_BASE_URL=https://api.deepseek.com
CAREERDECK_AI_MODEL=deepseek-chat
```

Document the Qwen alternative:

```text
CAREERDECK_AI_PROVIDER=qwen
CAREERDECK_AI_API_KEY=
CAREERDECK_AI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
CAREERDECK_AI_MODEL=qwen-plus
```

State that `OPENAI_API_KEY` remains a backward-compatible development fallback, not the default mainland production provider.

- [ ] **Step 2: Document production checks**

Add provider-key secrecy, quota failure behavior, timeout behavior, and a requirement to confirm the selected provider permits the intended users and data handling before adding a production key.

### Task 5: Verify and hand off

**Files:**
- No additional source files.

- [ ] **Step 1: Run the complete verification suite**

Run:

```powershell
npm run verify
```

Expected: all tests, typecheck, lint, build, and preview checks pass.

- [ ] **Step 2: Review the diff for secrets and scope**

Run:

```powershell
git diff --check
git diff -- .env.example lib/ai app/api/ai app/admin/settings docs
```

Confirm no real API key, database URL, authorization header, or student data is present.

- [ ] **Step 3: Record deployment variables for the selected provider**

Before production deployment, configure the chosen provider's key only in EdgeOne server environment variables. Do not add a key to GitHub, `.env.example`, browser code, or chat.
