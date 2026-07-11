CREATE TYPE user_role AS ENUM ('student', 'admin', 'owner');
CREATE TYPE invite_code_status AS ENUM ('unused', 'active', 'exhausted', 'disabled', 'expired');
CREATE TYPE ai_usage_status AS ENUM ('pending', 'success', 'failed');
CREATE TYPE feedback_type AS ENUM ('feature', 'usage', 'bug', 'ai_result', 'template', 'privacy', 'other');
CREATE TYPE feedback_status AS ENUM ('pending', 'reviewing', 'replied', 'resolved', 'closed');
CREATE TYPE feedback_priority AS ENUM ('low', 'normal', 'high', 'urgent');
CREATE TYPE feedback_author_type AS ENUM ('student', 'admin');

CREATE TABLE students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_id varchar(40) NOT NULL UNIQUE,
  display_name varchar(120),
  role user_role NOT NULL DEFAULT 'student',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(254) NOT NULL UNIQUE,
  name varchar(120),
  password_hash text NOT NULL,
  role user_role NOT NULL DEFAULT 'admin',
  failed_login_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE invite_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash varchar(80) NOT NULL UNIQUE,
  encrypted_code text,
  status invite_code_status NOT NULL DEFAULT 'unused',
  total_uses integer NOT NULL DEFAULT 3,
  used_uses integer NOT NULL DEFAULT 0,
  user_id uuid REFERENCES students(id),
  assigned_name varchar(120),
  note text,
  expires_at timestamptz,
  activated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES admin_users(id),
  CONSTRAINT invite_codes_usage_bounds CHECK (used_uses >= 0 AND total_uses >= 0 AND used_uses <= total_uses)
);

CREATE TABLE invite_code_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code_id uuid NOT NULL REFERENCES invite_codes(id),
  action varchar(80) NOT NULL,
  previous_value jsonb,
  new_value jsonb,
  admin_user_id uuid REFERENCES admin_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_usage_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES students(id),
  invite_code_id uuid REFERENCES invite_codes(id),
  resume_id varchar(120),
  feature varchar(80) NOT NULL,
  model varchar(120) NOT NULL,
  status ai_usage_status NOT NULL DEFAULT 'pending',
  input_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0,
  total_tokens integer NOT NULL DEFAULT 0,
  error_code varchar(120),
  error_message text,
  request_id varchar(120) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE TABLE feedback_tickets (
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

CREATE TABLE feedback_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id uuid NOT NULL REFERENCES feedback_tickets(id),
  author_type feedback_author_type NOT NULL,
  author_id varchar(120),
  content text NOT NULL,
  is_internal integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE feedback_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id uuid NOT NULL REFERENCES feedback_tickets(id),
  file_name varchar(240) NOT NULL,
  file_type varchar(120) NOT NULL,
  file_size integer NOT NULL,
  storage_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE feedback_ticket_counters (
  ticket_date varchar(8) PRIMARY KEY,
  last_sequence integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX invite_codes_status_idx ON invite_codes(status);
CREATE INDEX invite_codes_user_id_idx ON invite_codes(user_id);
CREATE INDEX invite_code_events_invite_code_id_idx ON invite_code_events(invite_code_id);
CREATE INDEX ai_usage_records_invite_code_id_idx ON ai_usage_records(invite_code_id);
CREATE INDEX ai_usage_records_user_id_idx ON ai_usage_records(user_id);
CREATE INDEX feedback_tickets_user_id_idx ON feedback_tickets(user_id);
CREATE INDEX feedback_tickets_status_idx ON feedback_tickets(status);
CREATE INDEX feedback_tickets_type_idx ON feedback_tickets(type);
CREATE INDEX feedback_replies_feedback_id_idx ON feedback_replies(feedback_id);
