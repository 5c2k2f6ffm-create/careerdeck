export type CareerDeckVisionSettings = {
  baseUrl: string;
  apiKeyConfigured: boolean;
  model: string;
  ocrModel: string;
  maxOutputTokens: number;
  timeoutMs: number;
};

type VisionEnvironment = Record<string, string | undefined>;

export type CareerDeckVisionExtractInput = {
  kind: "jd" | "resume";
  fileName: string;
  mimeType: string;
  base64: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  maxOutputTokens: number;
  timeoutMs: number;
  retryDelaysMs?: number[];
};

export type CareerDeckDocumentOcrInput = {
  fileName: string;
  mimeType: string;
  base64: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  timeoutMs: number;
  retryDelaysMs?: number[];
};

export type CareerDeckVisionExtractResult = {
  text: string;
  inputTokens: number;
  outputTokens: number;
};

const defaultVisionBaseUrl = "https://api.z.ai/api/paas/v4";
const defaultVisionModel = "glm-4.6v-flash";
const defaultOcrModel = "glm-ocr";
const defaultVisionMaxOutputTokens = 1200;
const defaultVisionTimeoutMs = 30000;
const defaultTransientRetryDelaysMs = [600, 1600];

export class VisionProviderRequestError extends Error {
  constructor(
    public readonly providerMessage: string,
    public readonly status: number,
  ) {
    super(`${providerMessage} (status ${status})`);
    this.name = "VisionProviderRequestError";
  }
}

function toBase64DataUrl(input: { base64: string; mimeType: string }) {
  if (/^(data:|https?:\/\/)/i.test(input.base64)) return input.base64;
  return `data:${input.mimeType || "application/octet-stream"};base64,${input.base64}`;
}

function shouldRetryDocumentOcrWithDataUrl(status: number) {
  return status === 400 || status === 415 || status === 422;
}

function shouldRetryTransientProviderStatus(status: number) {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function getTransientRetryDelays(input?: number[]) {
  return input ?? defaultTransientRetryDelaysMs;
}

async function wait(ms: number) {
  if (ms <= 0) return;
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTransientRetry(
  request: () => Promise<Response>,
  retryDelaysMs?: number[],
) {
  const delays = getTransientRetryDelays(retryDelaysMs);
  let response = await request();

  for (const delayMs of delays) {
    if (!shouldRetryTransientProviderStatus(response.status)) return response;
    await wait(delayMs);
    response = await request();
  }

  return response;
}

export function getVisionApiKey(env: VisionEnvironment = process.env) {
  return env.CAREERDECK_VISION_API_KEY?.trim()
    || env.ZAI_API_KEY?.trim()
    || "";
}

export function getVisionSettings(env: VisionEnvironment = process.env): CareerDeckVisionSettings {
  const apiKey = getVisionApiKey(env);

  return {
    baseUrl: env.CAREERDECK_VISION_BASE_URL?.trim() || defaultVisionBaseUrl,
    apiKeyConfigured: Boolean(apiKey),
    model: env.CAREERDECK_VISION_MODEL?.trim() || defaultVisionModel,
    ocrModel: env.CAREERDECK_OCR_MODEL?.trim() || defaultOcrModel,
    maxOutputTokens: Number(env.CAREERDECK_VISION_MAX_OUTPUT_TOKENS || defaultVisionMaxOutputTokens),
    timeoutMs: Number(env.CAREERDECK_VISION_TIMEOUT_MS || defaultVisionTimeoutMs),
  };
}

function buildExtractionPrompt(kind: CareerDeckVisionExtractInput["kind"]) {
  if (kind === "jd") {
    return [
      "你是 CareerDeck 的岗位要求提取器。",
      "只基于上传文件提取岗位要求，不要补充外部企业或岗位信息。",
      "输出纯文本中文，保留岗位名称、公司/行业、职责、任职要求、学历、经验、技能关键词和加分项。",
      "如果图片或 PDF 中没有某项信息，写“未识别”，不要编造。",
    ].join("\n");
  }

  return [
    "你是 CareerDeck 的简历内容提取器。",
    "只基于上传文件提取简历事实，不要优化、扩写或编造经历。",
    "输出纯文本中文，按个人信息、教育背景、实践经历、项目经历、技能证书整理。",
    "如果文件中没有某项信息，写“未识别”。",
  ].join("\n");
}

export async function callCareerDeckVisionExtract(input: CareerDeckVisionExtractInput) {
  if (!input.apiKey.trim()) {
    throw new Error("Vision provider API key is not configured.");
  }

  if (!input.baseUrl.trim()) {
    throw new Error("Vision provider base URL is not configured.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), input.timeoutMs);

  try {
    const response = await fetchWithTransientRetry(() => fetch(`${input.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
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
            content: [
              { type: "text", text: buildExtractionPrompt(input.kind) },
              {
                type: "image_url",
                image_url: {
                  url: input.base64,
                },
              },
            ],
          },
        ],
      }),
    }), input.retryDelaysMs);

    if (!response.ok) {
      let providerMessage = "Vision provider request failed.";
      try {
        const errorBody = (await response.json()) as { error?: { message?: string } | string };
        const candidate = typeof errorBody.error === "string" ? errorBody.error : errorBody.error?.message;
        if (candidate) providerMessage = candidate;
      } catch {
        // Keep the generic message if provider response is not JSON.
      }
      throw new VisionProviderRequestError(providerMessage, response.status);
    }

    const body = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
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
    } satisfies CareerDeckVisionExtractResult;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`Vision provider request timed out after ${input.timeoutMs}ms.`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function callCareerDeckDocumentOcr(input: CareerDeckDocumentOcrInput) {
  if (!input.apiKey.trim()) {
    throw new Error("Vision provider API key is not configured.");
  }

  if (!input.baseUrl.trim()) {
    throw new Error("Vision provider base URL is not configured.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), input.timeoutMs);
  const endpoint = `${input.baseUrl.replace(/\/+$/, "")}/layout_parsing`;

  const postLayoutParsing = (file: string) => fetch(endpoint, {
    method: "POST",
    signal: controller.signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.apiKey}`,
    },
    body: JSON.stringify({
      model: input.model,
      file,
    }),
  });

  try {
    let response = await fetchWithTransientRetry(
      () => postLayoutParsing(input.base64),
      input.retryDelaysMs,
    );
    if (shouldRetryDocumentOcrWithDataUrl(response.status) && !/^(data:|https?:\/\/)/i.test(input.base64)) {
      response = await fetchWithTransientRetry(
        () => postLayoutParsing(toBase64DataUrl(input)),
        input.retryDelaysMs,
      );
    }

    if (!response.ok) {
      let providerMessage = "Document OCR request failed.";
      try {
        const errorBody = (await response.json()) as {
          error?: { message?: string } | string;
          message?: string;
          msg?: string;
        };
        const candidate = typeof errorBody.error === "string"
          ? errorBody.error
          : errorBody.error?.message || errorBody.message || errorBody.msg;
        if (candidate) providerMessage = candidate;
      } catch {
        // Keep the generic message if provider response is not JSON.
      }
      throw new VisionProviderRequestError(providerMessage, response.status);
    }

    const body = (await response.json()) as {
      md_results?: string;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };
    const text = body.md_results?.trim() ?? "";

    return {
      text,
      inputTokens: body.usage?.prompt_tokens ?? body.usage?.total_tokens ?? 0,
      outputTokens: body.usage?.completion_tokens ?? 0,
    } satisfies CareerDeckVisionExtractResult;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`Document OCR request timed out after ${input.timeoutMs}ms.`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
