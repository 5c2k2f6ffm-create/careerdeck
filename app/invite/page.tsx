import type { Metadata } from "next";
import Link from "next/link";
import { InviteActivationForm } from "@/components/invite/invite-activation-form";
import { getDb } from "@/lib/db/connection";
import { getSystemSettings } from "@/lib/settings/system-settings";

export const metadata: Metadata = { title: "邀请码" };
export const dynamic = "force-dynamic";

export default async function InvitePage() {
  const settings = await getSystemSettings(getDb());
  const inviteGateRequired = settings.inviteGateRequired;

  return <main className="page-shell invite-page">
    <section className="invite-hero">
      <div>
        <p className="eyebrow">CareerDeck 权限说明</p>
        <h1>{inviteGateRequired ? "通过邀请码免费使用 AI" : "无需邀请码，直接使用 AI"}</h1>
        <p>
          {inviteGateRequired
            ? "CareerDeck 面向老师介绍的师弟师妹免费开放。输入管理员发放的邀请码，验证通过后即可使用 AI 优化和 JD 匹配。"
            : "管理员已关闭邀请码校验。当前无需输入邀请码，即可使用 AI 经历润色和 JD 匹配。"}
        </p>
        <p>简历编辑、保存和导出优先在本地完成，减少不必要的数据留存。</p>
      </div>
      <InviteActivationForm inviteGateRequired={inviteGateRequired} />
    </section>
    <section className="invite-guide" aria-labelledby="invite-guide-title">
      <div className="invite-guide-heading">
        <p className="eyebrow">使用说明</p>
        <h2 id="invite-guide-title">邀请码怎么使用</h2>
        <p>邀请码只负责开放 AI 能力，不影响模板浏览、简历编辑和文件导出。</p>
      </div>
      <ol className="invite-guide-steps">
        <li>
          <span>01</span>
          <div><h3>获取邀请码</h3><p>由管理员发放，每个邀请码可设置可使用学生数和每位学生的 AI 次数。</p></div>
        </li>
        <li>
          <span>02</span>
          <div><h3>在当前浏览器验证</h3><p>验证成功后，服务端会识别当前浏览器，并在调用 AI 时检查剩余次数。</p></div>
        </li>
        <li>
          <span>03</span>
          <div><h3>按需使用 AI</h3><p>已开放的 AI 能力包括经历润色和 JD 匹配，每次调用会计入当前学生的使用次数。</p></div>
        </li>
      </ol>
      <p className="invite-guide-help">验证或使用遇到问题，可前往 <Link className="text-link" href="/feedback">意见反馈</Link> 提交情况。</p>
    </section>
  </main>;
}
