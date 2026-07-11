import type {
  AdminFeedbackTicketView,
  FeedbackStatus,
  FeedbackType,
} from "@/lib/feedback/feedback-store";

const feedbackStatuses: FeedbackStatus[] = ["pending", "reviewing", "replied", "resolved", "closed"];
const feedbackTypes: FeedbackType[] = [
  "feature",
  "usage",
  "bug",
  "ai_result",
  "template",
  "privacy",
  "other",
];

export type FeedbackAdminFilters = {
  status?: string | null;
  type?: string | null;
  q?: string | null;
};

function normalizeSearch(value: string | null | undefined) {
  return value?.trim().toLowerCase() ?? "";
}

export function filterAdminFeedbackTickets(
  tickets: AdminFeedbackTicketView[],
  filters: FeedbackAdminFilters,
) {
  const status = feedbackStatuses.includes(filters.status as FeedbackStatus)
    ? (filters.status as FeedbackStatus)
    : null;
  const type = feedbackTypes.includes(filters.type as FeedbackType)
    ? (filters.type as FeedbackType)
    : null;
  const query = normalizeSearch(filters.q);

  return tickets.filter((ticket) => {
    if (status && ticket.status !== status) {
      return false;
    }

    if (type && ticket.type !== type) {
      return false;
    }

    if (!query) {
      return true;
    }

    return [
      ticket.ticketNumber,
      ticket.title,
      ticket.content,
      ticket.contact ?? "",
      ticket.relatedPage ?? "",
      ticket.internalNote ?? "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });
}

function escapeCsv(value: string | null | undefined) {
  const text = value ?? "";
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function createFeedbackCsv(tickets: AdminFeedbackTicketView[]) {
  const header = [
    "ticketNumber",
    "type",
    "status",
    "priority",
    "title",
    "contact",
    "relatedPage",
    "createdAt",
  ];
  const rows = tickets.map((ticket) => [
    ticket.ticketNumber,
    ticket.type,
    ticket.status,
    ticket.priority,
    ticket.title,
    ticket.contact ?? "",
    ticket.relatedPage ?? "",
    ticket.createdAt ?? "",
  ]);

  return [header, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
}
