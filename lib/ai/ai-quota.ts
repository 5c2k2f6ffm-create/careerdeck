type AiFeature = "resume_draft" | "experience_rewrite" | "jd_match" | string;

type AiQuotaRequest = {
  userId: string;
  requestId: string;
  feature: AiFeature;
  resumeId?: string;
  model: string;
  input: string;
};

type AiCallResult = {
  text: string;
  inputTokens: number;
  outputTokens: number;
};

type UsableInvite = {
  inviteCodeId: string;
  remainingUses: number;
};

type CompletedAiResult = {
  text: string;
  remainingUses: number;
};

type PendingRecord = {
  id: string;
};

type AiQuotaRepository = {
  getCompletedResultByRequestId?: (
    requestId: string,
    userId: string,
  ) => Promise<CompletedAiResult | null>;
  getUsableInvite: (userId: string) => Promise<UsableInvite | null>;
  createPendingRecord: (input: {
    userId: string;
    inviteCodeId: string;
    requestId: string;
    feature: AiFeature;
    resumeId?: string;
    model: string;
  }) => Promise<PendingRecord>;
  markFailed: (usageRecordId: string, errorCode: string, errorMessage: string) => Promise<void>;
  markSuccessAndDecrement: (input: {
    usageRecordId: string;
    userId: string;
    inviteCodeId: string;
    requestId: string;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  }) => Promise<{ remainingUses: number } | null>;
};

type RunAiRequestInput = {
  repo: AiQuotaRepository;
  request: AiQuotaRequest;
  callAi: () => Promise<AiCallResult>;
};

const exhaustedInviteAiMessage = "该邀请码的AI机会已使用完毕";

function isValidAiResult(result: AiCallResult) {
  return Boolean(result.text.trim()) && result.inputTokens >= 0 && result.outputTokens >= 0;
}

export async function runAiRequestWithQuota(input: RunAiRequestInput) {
  const existingResult = await input.repo.getCompletedResultByRequestId?.(
    input.request.requestId,
    input.request.userId,
  );

  if (existingResult) {
    return {
      ok: true as const,
      text: existingResult.text,
      remainingUses: existingResult.remainingUses,
      reused: true as const,
    };
  }

  const invite = await input.repo.getUsableInvite(input.request.userId);

  if (!invite) {
    return {
      ok: false as const,
      error: "quota_exhausted",
      message: exhaustedInviteAiMessage,
    };
  }

  const pendingRecord = await input.repo.createPendingRecord({
    userId: input.request.userId,
    inviteCodeId: invite.inviteCodeId,
    requestId: input.request.requestId,
    feature: input.request.feature,
    resumeId: input.request.resumeId,
    model: input.request.model,
  });

  try {
    const aiResult = await input.callAi();

    if (!isValidAiResult(aiResult)) {
      await input.repo.markFailed(
        pendingRecord.id,
        "invalid_ai_response",
        "AI response failed validation.",
      );

      return {
        ok: false as const,
        error: "invalid_ai_response",
        message: "AI 返回结果格式异常，未扣减次数。",
      };
    }

    const deduction = await input.repo.markSuccessAndDecrement({
      usageRecordId: pendingRecord.id,
      userId: input.request.userId,
      inviteCodeId: invite.inviteCodeId,
      requestId: input.request.requestId,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
      totalTokens: aiResult.inputTokens + aiResult.outputTokens,
    });

    if (!deduction) {
      await input.repo.markFailed(pendingRecord.id, "quota_exhausted", "No remaining invite uses.");

      return {
        ok: false as const,
        error: "quota_exhausted",
        message: exhaustedInviteAiMessage,
      };
    }

    return {
      ok: true as const,
      text: aiResult.text,
      remainingUses: deduction.remainingUses,
    };
  } catch {
    await input.repo.markFailed(
      pendingRecord.id,
      "ai_request_failed",
      "AI provider request failed.",
    );

    return {
      ok: false as const,
      error: "ai_request_failed",
      message: "AI 服务暂时不可用，请稍后重试。",
    };
  }
}
