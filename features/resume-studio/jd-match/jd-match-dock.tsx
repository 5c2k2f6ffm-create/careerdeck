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
        <span className="studio-pill">已预留</span>
      </div>
      <p>
        底层 API 已保留 <code>{jdMatchFeatureKey}</code> 功能标识。当前入口由独立
        JD 模块管理，后续接入新的 skill 或 JD 匹配服务时，只改这个模块和服务端适配层，
        不影响简历编辑、模板渲染和导出流程。
      </p>
      <textarea
        aria-label="粘贴职位 JD"
        data-ai-feature={channel.feature}
        disabled
        placeholder="后续可在这里粘贴岗位 JD，生成匹配报告、关键词建议和经历优化方向。"
        rows={4}
      />
      <button className="button button-secondary" disabled type="button">
        等待接入 JD skill
      </button>
    </section>
  );
}

