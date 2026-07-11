import type { Metadata } from "next";
import Link from "next/link";

import { InviteActivationForm } from "@/components/invite/invite-activation-form";

export const metadata: Metadata = {
  title: "邀请码",
};

export default function InvitePage() {
  return (
    <main className="page-shell invite-page">
      <section className="invite-hero">
        <div>
          <p className="eyebrow">CareerDeck 邀请码</p>
          <h1>输入邀请码，获得 3 次免费 AI 简历优化机会</h1>
          <p>
            所有简历模板、编辑、本地保存和导出仍然永久免费。AI 功能通过邀请码开放，次数耗尽后只提示联系管理员，不出现价格、套餐或支付入口。
          </p>
          <p>
            CareerDeck 默认不保存所有用户生成的简历资料；只有你主动选择云端保存、提交反馈或使用邀请码/AI 功能时，才保存完成该功能所必需的最少信息。
          </p>
        </div>
        <InviteActivationForm />
      </section>

      <section className="invite-faq" aria-labelledby="invite-faq-title">
        <div>
          <h2 id="invite-faq-title">常见问题</h2>
          <p>邀请码激活后会绑定到服务端学生身份，刷新页面或清除浏览器数据不能重置次数。</p>
        </div>
        <div>
          <h3>AI 失败会扣次数吗？</h3>
          <p>不会。只有成功完成并通过结构校验的 AI 请求才会扣减一次。</p>
        </div>
        <div>
          <h3>次数用完后还能继续用简历功能吗？</h3>
          <p>可以。模板、编辑、本地保存、PDF、DOCX 和 JSON 导出仍然免费。</p>
        </div>
        <div>
          <h3>遇到问题怎么办？</h3>
          <p>
            可以通过{" "}
            <Link className="text-link" href="/feedback">
              意见反馈入口
            </Link>{" "}
            联系管理员处理。
          </p>
        </div>
      </section>
    </main>
  );
}
