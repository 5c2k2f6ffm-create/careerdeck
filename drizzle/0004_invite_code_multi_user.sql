ALTER TABLE invite_codes
  ADD COLUMN IF NOT EXISTS max_users integer NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS used_users integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS invite_code_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code_id uuid NOT NULL REFERENCES invite_codes(id),
  student_id uuid NOT NULL REFERENCES students(id),
  used_uses integer NOT NULL DEFAULT 0,
  activated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT invite_code_students_unique UNIQUE (invite_code_id, student_id),
  CONSTRAINT invite_code_students_usage_bounds CHECK (used_uses >= 0)
);

ALTER TABLE invite_codes
  ADD CONSTRAINT invite_codes_user_usage_bounds
  CHECK (used_users >= 0 AND max_users >= 0 AND used_users <= max_users);

CREATE INDEX IF NOT EXISTS invite_code_students_invite_idx ON invite_code_students(invite_code_id);
CREATE INDEX IF NOT EXISTS invite_code_students_student_idx ON invite_code_students(student_id);

INSERT INTO invite_code_students (invite_code_id, student_id, used_uses, activated_at)
SELECT id, user_id, used_uses, COALESCE(activated_at, now())
FROM invite_codes
WHERE user_id IS NOT NULL
ON CONFLICT (invite_code_id, student_id) DO NOTHING;

UPDATE invite_codes
SET used_users = 1
WHERE user_id IS NOT NULL AND used_users = 0;
