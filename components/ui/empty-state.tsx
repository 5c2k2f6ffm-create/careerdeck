import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="empty-state">
      <h1>{title}</h1>
      <p>{description}</p>
      {action}
    </section>
  );
}
