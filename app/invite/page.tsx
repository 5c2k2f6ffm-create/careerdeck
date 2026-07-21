import type { Metadata } from "next";
import Link from "next/link";
import { InviteActivationForm } from "@/components/invite/invite-activation-form";

export const metadata: Metadata = { title: "邀请码" };

export default function InvitePage() {
  return <main className="page-shell invite-page">
    <section className="invite-hero">
      <div>
        <p className="eyebrow">CareerDeck 权限说明</p>
        <h1>通过邀请码免费使用 AI</h1>
        <p>CareerDeck 面向老师介绍的师弟师妹免费开放。输入管理员发放的邀请码，验证通过后即可使用 AI 优化和 JD 匹配。</p>
        <p>简历编辑、保存和导出优先在本地完成，减少不必要的数据留存。</p>
      </div>
      <InviteActivationForm />
    </section>
    <section className="invite-faq" aria-labelledby="invite-faq-title">
      <div><h2 id="invite-faq-title">常见问题</h2><p>邀请码只用于开放 AI 功能，验证通过后即可免费使用。</p></div>
      <div><h3>邀请码可以重新设置吗？</h3><p>可以。管理员可以在后台生成新邀请码，并停用旧邀请码。</p></div>
      <div><h3>遇到问题怎么办？</h3><p>可以通过 <Link className="text-link" href="/feedback">意见反馈入口</Link> 联系管理员。</p></div>
    </section>
  </main>;
}
