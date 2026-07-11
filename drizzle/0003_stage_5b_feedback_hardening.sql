CREATE TABLE IF NOT EXISTS feedback_ticket_counters (
  ticket_date varchar(8) PRIMARY KEY,
  last_sequence integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO feedback_ticket_counters (ticket_date, last_sequence)
SELECT
  substring(ticket_number from 4 for 8) AS ticket_date,
  max(substring(ticket_number from 13 for 4)::integer) AS last_sequence
FROM feedback_tickets
WHERE ticket_number ~ '^FB-[0-9]{8}-[0-9]{4}$'
GROUP BY substring(ticket_number from 4 for 8)
ON CONFLICT (ticket_date) DO UPDATE
SET
  last_sequence = greatest(feedback_ticket_counters.last_sequence, excluded.last_sequence),
  updated_at = now();
