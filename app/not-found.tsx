import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";

export default function NotFoundPage() {
  return (
    <EmptyState
      title="没有找到这个页面"
      description="链接可能已经失效，或对应的简历演示内容不存在。"
      action={
        <Link className="button button-primary" href="/dashboard">
          返回工作台
        </Link>
      }
    />
  );
}
