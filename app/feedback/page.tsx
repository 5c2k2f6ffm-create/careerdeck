import type { Metadata } from "next";
import Link from "next/link";

import { FeedbackForm } from "@/components/feedback/feedback-form";

export const metadata: Metadata = {
  title: "学生意见反馈",
};

export default function FeedbackPage() {
  return (
    <main className="page-shell feedback-page">
      <section className="feedback-hero">
        <div>
          <p className="eyebrow">CareerDeck Feedback</p>
          <h1>告诉我们哪里不顺手，管理员会在后台处理并回复。</h1>
          <p>
            反馈平台只用于改进公益简历工具，不公开展示其他同学的内容。提交后会生成反馈编号和查询凭证，用于查看处理状态。
          </p>
          <p>
            CareerDeck 不会因为反馈而保存你的全部简历资料；表单只记录你主动填写的反馈内容、关联页面和必要的处理记录。
          </p>
          <div className="feedback-contact">
            <img src="/wechat-contact.jpg" alt="微信二维码" />
            <p>如有问题和需要可以联系我！</p>
          </div>
          <Link className="button button-secondary" href="/invite">
            返回邀请码
          </Link>
        </div>
        <FeedbackForm />
      </section>
    </main>
  );
}
