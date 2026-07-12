import { buildAiPrompt, type ResumeAiFeature } from "@/lib/ai/ai-feature-registry";

export type CareerDeckAiSettings = {
  model: string;
  maxInputChars: number;
  maxOutputTokens: number;
  timeoutMs: number;
};

export type CareerDeckAiCallInput = {
  feature: ResumeAiFeature;
  input: string;
  model: string;
  maxOutputTokens: number;
  timeoutMs: number;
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

export function getAiSettings(env = process.env): CareerDeckAiSettings {
  return {
    model: env.CAREERDECK_AI_MODEL || defaultModel,
    maxInputChars: Number(env.CAREERDECK_AI_MAX_INPUT_CHARS || defaultMaxInputChars),
    maxOutputTokens: Number(env.CAREERDECK_AI_MAX_OUTPUT_TOKENS || defaultMaxOutputTokens),
    timeoutMs: Number(env.CAREERDECK_AI_TIMEOUT_MS || defaultTimeoutMs),
  };
}

export function validateAiInputLength(input: string, settings = getAiSettings()) {
  return input.trim().length > 0 && input.length <= settings.maxInputChars;
}

export async function callOpenAiForCareerDeck(input: CareerDeckAiCallInput) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), input.timeoutMs);

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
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
