CREATE TABLE IF NOT EXISTS system_settings (
  id varchar(80) PRIMARY KEY,
  invite_gate_required integer NOT NULL DEFAULT 1,
  updated_by uuid REFERENCES admin_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT system_settings_invite_gate_required_bool
    CHECK (invite_gate_required IN (0, 1))
);

INSERT INTO system_settings (id, invite_gate_required)
VALUES ('global', 1)
ON CONFLICT (id) DO NOTHING;
