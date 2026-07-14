import { buildAiPrompt, type ResumeAiFeature } from "@/lib/ai/ai-feature-registry";

export type CareerDeckAiSettings = {
  provider: CareerDeckAiProvider;
  baseUrl: string;
  apiKeyConfigured: boolean;
  model: string;
  maxInputChars: number;
  maxOutputTokens: number;
  timeoutMs: number;
};

export type CareerDeckAiProvider = "disabled" | "openai" | "deepseek" | "qwen" | "custom";

type AiEnvironment = Record<string, string | undefined>;

export type CareerDeckAiCallInput = {
  feature: ResumeAiFeature;
  input: string;
  model: string;
  maxOutputTokens: number;
  timeoutMs: number;
  baseUrl: string;
  apiKey: string;
};

export type CareerDeckAiCallResult = {
  text: string;
  inputTokens: number;
  outputTokens: number;
};

const defaultModel = "gpt-4o-mini";
const defaultMaxInputChars = 6000;
const defaultMaxOutputTokens = 700;
const defaultTimeoutMs = 20000;

const providerDefaults: Record<Exclude<CareerDeckAiProvider, "disabled" | "custom">, {
  baseUrl: string;
  model: string;
}> = {
  openai: {
    baseUrl: "https://api.openai.com/v1",
    model: defaultModel,
  },
  deepseek: {
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-chat",
  },
  qwen: {
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus",
  },
};

function normalizeProvider(value: string | undefined): CareerDeckAiProvider | undefined {
  const provider = value?.trim().toLowerCase();

  if (provider === "openai" || provider === "deepseek" || provider === "qwen" || provider === "custom") {
    return provider;
  }

  return undefined;
}

function getConfiguredApiKey(env: AiEnvironment) {
  return env.CAREERDECK_AI_API_KEY?.trim() || env.OPENAI_API_KEY?.trim() || "";
}

export function getAiApiKey(env: AiEnvironment = process.env) {
  return getConfiguredApiKey(env);
}

export function getAiSettings(env: AiEnvironment = process.env): CareerDeckAiSettings {
  const configuredProvider = normalizeProvider(env.CAREERDECK_AI_PROVIDER);
  const apiKey = getConfiguredApiKey(env);
  const provider =
    configuredProvider ??
    (env.CAREERDECK_AI_BASE_URL?.trim() ? "custom" : apiKey ? "openai" : "disabled");
  const preset = provider === "openai" || provider === "deepseek" || provider === "qwen"
    ? providerDefaults[provider]
    : undefined;

  return {
    provider,
    baseUrl: env.CAREERDECK_AI_BASE_URL?.trim() || preset?.baseUrl || "",
    apiKeyConfigured: Boolean(apiKey),
    model: env.CAREERDECK_AI_MODEL || preset?.model || defaultModel,
    maxInputChars: Number(env.CAREERDECK_AI_MAX_INPUT_CHARS || defaultMaxInputChars),
    maxOutputTokens: Number(env.CAREERDECK_AI_MAX_OUTPUT_TOKENS || defaultMaxOutputTokens),
    timeoutMs: Number(env.CAREERDECK_AI_TIMEOUT_MS || defaultTimeoutMs),
  };
}

export function validateAiInputLength(input: string, settings = getAiSettings()) {
  return input.trim().length > 0 && input.length <= settings.maxInputChars;
}

export async function callCareerDeckAi(input: CareerDeckAiCallInput) {
  if (!input.apiKey.trim()) {
    throw new Error("AI provider API key is not configured.");
  }

  if (!input.baseUrl.trim()) {
    throw new Error("AI provider base URL is not configured.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), input.timeoutMs);

  try {
    const endpoint = `${input.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const response = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${input.apiKey}`,
      },
      body: JSON.stringify({
        model: input.model,
        max_tokens: input.maxOutputTokens,
        messages: [
          {
            role: "user",
            content: buildAiPrompt(input.feature, input.input),
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI request failed with status ${response.status}`);
    }

    const body = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
      };
    };
    const text = body.choices?.[0]?.message?.content?.trim() ?? "";

    return {
      text,
      inputTokens: body.usage?.prompt_tokens ?? 0,
      outputTokens: body.usage?.completion_tokens ?? 0,
    } satisfies CareerDeckAiCallResult;
  } finally {
    clearTimeout(timeout);
  }
}

export const callOpenAiForCareerDeck = callCareerDeckAi;
