import {
  getJdMatchChannel,
  jdMatchFeatureKey,
} from "@/features/resume-studio/jd-match/jd-match-adapter";

export function JdMatchDock() {
  const channel = getJdMatchChannel();

  return (
    <section className="studio-card studio-jd-dock" aria-labelledby="studio-jd-title">
      <div className="studio-card-heading">
        <div>
          <p className="studio-card-kicker">AI channel</p>
          <h3 id="studio-jd-title">{channel.label}</h3>
        </div>
        <span className="studio-pill">可用</span>
      </div>
      <p>
        底层 API 已保留 <code>{jdMatchFeatureKey}</code> 功能标识。当前入口由独立
        JD 模块管理，当前支持粘贴文本分析，输出匹配亮点、缺口、关键词建议和事实追问。
      </p>
      <textarea
        aria-label="粘贴职位 JD"
        data-ai-feature={channel.feature}
        placeholder="请粘贴岗位 JD（第一版支持文本）"
        rows={4}
      />
      <button className="button button-secondary" type="button">
        开始匹配
      </button>
    </section>
  );
}

