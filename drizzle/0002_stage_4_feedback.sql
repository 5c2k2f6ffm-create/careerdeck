DO $$ BEGIN
  CREATE TYPE feedback_type AS ENUM ('feature', 'usage', 'bug', 'ai_result', 'template', 'privacy', 'other');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE feedback_status AS ENUM ('pending', 'reviewing', 'replied', 'resolved', 'closed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE feedback_priority AS ENUM ('low', 'normal', 'high', 'urgent');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE feedback_author_type AS ENUM ('student', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS feedback_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number varchar(32) NOT NULL UNIQUE,
  user_id uuid REFERENCES students(id),
  invite_code_id uuid REFERENCES invite_codes(id),
  type feedback_type NOT NULL,
  title varchar(160) NOT NULL,
  content text NOT NULL,
  contact varchar(254),
  related_page text,
  resume_id varchar(120),
  ai_usage_record_id uuid REFERENCES ai_usage_records(id),
  status feedback_status NOT NULL DEFAULT 'pending',
  priority feedback_priority NOT NULL DEFAULT 'normal',
  internal_note text,
  lookup_token_hash varchar(80) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS feedback_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id uuid NOT NULL REFERENCES feedback_tickets(id),
  author_type feedback_author_type NOT NULL,
  author_id varchar(120),
  content text NOT NULL,
  is_internal integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS feedback_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id uuid NOT NULL REFERENCES feedback_tickets(id),
  file_name varchar(240) NOT NULL,
  file_type varchar(120) NOT NULL,
  file_size integer NOT NULL,
  storage_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS feedback_ticket_counters (
  ticket_date varchar(8) PRIMARY KEY,
  last_sequence integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS feedback_tickets_user_id_idx ON feedback_tickets(user_id);
CREATE INDEX IF NOT EXISTS feedback_tickets_status_idx ON feedback_tickets(status);
CREATE INDEX IF NOT EXISTS feedback_tickets_type_idx ON feedback_tickets(type);
CREATE INDEX IF NOT EXISTS feedback_replies_feedback_id_idx ON feedback_replies(feedback_id);
