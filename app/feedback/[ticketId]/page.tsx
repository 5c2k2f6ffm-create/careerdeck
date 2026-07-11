import type { Metadata } from "next";
import Link from "next/link";

import { FeedbackLookup } from "@/components/feedback/feedback-lookup";

export const metadata: Metadata = {
  title: "查看反馈处理状态",
};

type FeedbackTicketPageProps = {
  params: Promise<{
    ticketId: string;
  }>;
};

export default async function FeedbackTicketPage({ params }: FeedbackTicketPageProps) {
  const { ticketId } = await params;

  return (
    <main className="page-shell feedback-page">
      <Link className="text-link" href="/feedback">
        返回反馈入口
      </Link>
      <FeedbackLookup ticketNumber={decodeURIComponent(ticketId)} />
    </main>
  );
}
