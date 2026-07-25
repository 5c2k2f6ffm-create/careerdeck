export type JdMatchReport = {
  score: number | null;
  scoreSummary: string;
  highlights: string[];
  gaps: string[];
  keywords: string[];
  resumeDirections: string[];
};

type JdMatchReportSectionKey = Exclude<keyof JdMatchReport, "score" | "scoreSummary"> | "score";

const sectionDefinitions: Array<{ key: JdMatchReportSectionKey; titles: string[] }> = [
  { key: "score", titles: ["匹配度", "匹配度评分", "岗位匹配度", "综合匹配度", "匹配得分"] },
  { key: "highlights", titles: ["匹配亮点", "优势亮点", "简历亮点"] },
  { key: "gaps", titles: ["能力缺口", "待补充事实", "短板缺口"] },
  { key: "keywords", titles: ["关键词建议", "关键词", "建议关键词"] },
  {
    key: "resumeDirections",
    titles: ["可优化的简历段落方向", "简历段落方向", "优化方向", "可优化段落", "简历优化方向"],
  },
];

const emptyReport: JdMatchReport = {
  score: null,
  scoreSummary: "暂未识别到明确匹配度，可重新生成报告获得百分制评分。",
  highlights: [],
  gaps: [],
  keywords: [],
  resumeDirections: [],
};

function stripDecorations(value: string) {
  return value
    .replace(/\r/g, "")
    .replace(/[※＊]/g, "")
    .replace(/\*\*/g, "")
    .replace(/^#+\s*/, "")
    .replace(/^[-*•·\s]+/, "")
    .replace(/^[一二三四五六七八九十0-9]+[、.．)）]\s*/, "")
    .replace(/^第[一二三四五六七八九十0-9]+[部分章节点项条]*[：:\s-]*/, "")
    .trim();
}

function stripSectionTitle(value: string) {
  return stripDecorations(value)
    .replace(/[（(].*?[）)]/g, "")
    .replace(/[：:：\s-]+$/g, "")
    .trim();
}

function detectSection(line: string) {
  const cleanLine = stripDecorations(line);
  const normalizedLine = stripSectionTitle(cleanLine);

  for (const definition of sectionDefinitions) {
    for (const title of definition.titles) {
      const normalizedTitle = stripSectionTitle(title);
      const hasInlineRemainder = normalizedLine.startsWith(`${normalizedTitle}：`) || normalizedLine.startsWith(`${normalizedTitle}:`);

      if (normalizedLine === normalizedTitle || hasInlineRemainder) {
        const colonIndex = cleanLine.search(/[：:]/u);
        const remainder = hasInlineRemainder && colonIndex >= 0
          ? cleanLine.slice(colonIndex + 1).trim()
          : "";

        return {
          key: definition.key,
          remainder: stripDecorations(remainder),
        };
      }
    }
  }

  return null;
}

function extractScore(text: string) {
  const match = text.match(/(?:匹配度|评分|综合匹配)[^\d]{0,12}(\d{1,3})\s*(?:\/\s*100|分|%|％)?/u)
    ?? text.match(/(\d{1,3})\s*(?:\/\s*100|分|%|％)/u);

  if (!match) {
    return null;
  }

  const score = Number(match[1]);

  if (!Number.isFinite(score)) {
    return null;
  }

  return Math.max(0, Math.min(100, score));
}

function cleanupScoreSummary(items: string[], score: number | null) {
  const cleaned = items
    .map((item) => item.replace(/\d{1,3}\s*(?:\/\s*100|分|%|％)/u, "").replace(/^[：:\s-]+/, "").trim())
    .filter(Boolean);

  if (cleaned[0]) {
    return cleaned[0];
  }

  if (score === null) {
    return emptyReport.scoreSummary;
  }

  if (score >= 85) {
    return "当前简历与岗位要求高度匹配，可重点强化证据密度。";
  }

  if (score >= 70) {
    return "当前简历与岗位要求较匹配，补足关键工具和场景证据后更稳。";
  }

  if (score >= 55) {
    return "当前简历具备部分相关基础，需要补充更直接的岗位证据。";
  }

  return "当前简历与岗位要求匹配度偏低，建议先补齐核心能力和项目事实。";
}

function splitKeywords(items: string[]) {
  return items
    .flatMap((item) => item.split(/[、，,；;|/]/u))
    .map((item) => stripDecorations(item).replace(/^(建议补充|建议强化|可加入|关键词)[：:\s]*/u, "").trim())
    .filter(Boolean)
    .slice(0, 12);
}

function splitPotentialListItems(item: string) {
  return item
    .replace(/\*\*/g, "")
    .replace(/\s+(?=[-*•·]\s+)/gu, "\n")
    .replace(/\s+(?=(?:[一二三四五六七八九十0-9]+[、.．)）]\s+))/gu, "\n")
    .split(/\n+/u);
}

function compactItems(items: string[]) {
  return items
    .flatMap(splitPotentialListItems)
    .map((item) => stripDecorations(item).replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .filter((item) => !/^[-—_]{3,}$/u.test(item))
    .slice(0, 6);
}

export function parseJdMatchReport(text: string): JdMatchReport {
  const lines = text.split(/\n+/u);
  const sections: Record<JdMatchReportSectionKey, string[]> = {
    score: [],
    highlights: [],
    gaps: [],
    keywords: [],
    resumeDirections: [],
  };
  let currentSection: JdMatchReportSectionKey | null = null;

  for (const rawLine of lines) {
    const cleanLine = stripDecorations(rawLine);

    if (!cleanLine || /^[-—_]{3,}$/u.test(cleanLine) || /^好的[，,]/u.test(cleanLine)) {
      continue;
    }

    const section = detectSection(cleanLine);

    if (section) {
      currentSection = section.key;

      if (section.remainder) {
        sections[currentSection].push(section.remainder);
      }

      continue;
    }

    if (currentSection) {
      sections[currentSection].push(cleanLine);
    }
  }

  const scoreText = [text, ...sections.score].join("\n");
  const score = extractScore(scoreText);
  const report: JdMatchReport = {
    score,
    scoreSummary: cleanupScoreSummary(compactItems(sections.score), score),
    highlights: compactItems(sections.highlights),
    gaps: compactItems(sections.gaps),
    keywords: splitKeywords(sections.keywords),
    resumeDirections: compactItems(sections.resumeDirections),
  };

  const hasStructuredContent =
    report.highlights.length > 0
    || report.gaps.length > 0
    || report.keywords.length > 0
    || report.resumeDirections.length > 0;

  if (hasStructuredContent) {
    return report;
  }

  return {
    ...report,
    resumeDirections: compactItems(lines).slice(0, 4),
  };
}
