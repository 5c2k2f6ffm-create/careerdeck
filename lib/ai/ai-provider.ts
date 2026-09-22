import { buildAiPrompt, type ResumeAiFeature } from "@/lib/ai/ai-feature-registry";

export type CareerDeckAiSettings = {
  provider: CareerDeckAiProvider;
  apiKeySource: "platform" | "user_key" | "school_key";
  baseUrl: string;
  apiKeyConfigured: boolean;
  model: string;
  maxInputChars: number;
  maxOutputTokens: number;
  timeoutMs: number;
  proxyConfigured: boolean;
};

export type CareerDeckAiProvider = "disabled" | "openai" | "deepseek" | "qwen" | "custom";

type AiEnvironment = Record<string, string | undefined>;
type FetchDispatcher = { close?: () => void };

export type CareerDeckAiCallInput = {
  feature: ResumeAiFeature;
  input: string;
  model: string;
  maxOutputTokens: number;
  timeoutMs: number;
  baseUrl: string;
  apiKey: string;
  provider?: CareerDeckAiProvider;
  responseFormat?: "json_object";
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
const jsonObjectResponseFormatProviders = new Set<CareerDeckAiProvider>(["openai", "deepseek", "qwen"]);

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
    model: "deepseek-v4-flash",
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
    apiKeySource: env.CAREERDECK_AI_KEY_SOURCE === "user_key" || env.CAREERDECK_AI_KEY_SOURCE === "school_key"
      ? env.CAREERDECK_AI_KEY_SOURCE
      : "platform",
    baseUrl: env.CAREERDECK_AI_BASE_URL?.trim() || preset?.baseUrl || "",
    apiKeyConfigured: Boolean(apiKey),
    model: env.CAREERDECK_AI_MODEL || preset?.model || defaultModel,
    maxInputChars: Number(env.CAREERDECK_AI_MAX_INPUT_CHARS || defaultMaxInputChars),
    maxOutputTokens: Number(env.CAREERDECK_AI_MAX_OUTPUT_TOKENS || defaultMaxOutputTokens),
    timeoutMs: Number(env.CAREERDECK_AI_TIMEOUT_MS || defaultTimeoutMs),
    proxyConfigured: Boolean(env.CAREERDECK_AI_PROXY_URL?.trim() || env.HTTPS_PROXY?.trim()),
  };
}

export function validateAiInputLength(input: string, settings = getAiSettings()) {
  return input.trim().length > 0 && input.length <= settings.maxInputChars;
}

async function createProxyDispatcher(proxyUrl: string): Promise<FetchDispatcher> {
  try {
    const importer = new Function("specifier", "return import(specifier)") as (
      specifier: string,
    ) => Promise<{ ProxyAgent: new (url: string) => FetchDispatcher }>;
    const { ProxyAgent } = await importer("undici");
    return new ProxyAgent(proxyUrl);
  } catch {
    throw new Error("HTTPS proxy is configured, but the optional undici proxy runtime is unavailable.");
  }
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
  const proxyUrl = process.env.CAREERDECK_AI_PROXY_URL?.trim() || process.env.HTTPS_PROXY?.trim();
  const dispatcher = proxyUrl ? await createProxyDispatcher(proxyUrl) : undefined;

  try {
    const endpoint = `${input.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const useJsonObjectResponseFormat = input.responseFormat === "json_object" && input.provider
      ? jsonObjectResponseFormatProviders.has(input.provider)
      : false;
    const requestOptions: RequestInit & { dispatcher?: FetchDispatcher } = {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${input.apiKey}`,
      },
      body: JSON.stringify({
        model: input.model,
        max_tokens: input.maxOutputTokens,
        thinking: { type: "disabled" },
        ...(useJsonObjectResponseFormat ? { response_format: { type: "json_object" } } : {}),
        messages: [
          {
            role: "user",
            content: buildAiPrompt(input.feature, input.input),
          },
        ],
      }),
    };
    if (dispatcher) requestOptions.dispatcher = dispatcher;
    const response = await fetch(endpoint, requestOptions);

    if (!response.ok) {
      let providerMessage = "AI provider request failed.";
      try {
        const errorBody = (await response.json()) as { error?: { message?: string } | string };
        const candidate = typeof errorBody.error === "string" ? errorBody.error : errorBody.error?.message;
        if (candidate) providerMessage = candidate;
      } catch {
        // Keep a generic message when the provider does not return JSON.
      }
      throw new Error(`${providerMessage} (status ${response.status})`);
    }

    const body = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>;
      usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
      };
    };
    const content = body.choices?.[0]?.message?.content;
    const text = typeof content === "string"
      ? content.trim()
      : Array.isArray(content)
        ? content.map((part) => part.text ?? "").join("").trim()
        : "";

    return {
      text,
      inputTokens: body.usage?.prompt_tokens ?? 0,
      outputTokens: body.usage?.completion_tokens ?? 0,
    } satisfies CareerDeckAiCallResult;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`AI provider request timed out after ${input.timeoutMs}ms.`);
    }
    if (error instanceof TypeError && /fetch failed/i.test(error.message)) {
      throw new Error("Unable to connect to the AI provider. Check HTTPS proxy, firewall, or network access to api.deepseek.com:443.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    dispatcher?.close?.();
  }
}

export const callOpenAiForCareerDeck = callCareerDeckAi;
