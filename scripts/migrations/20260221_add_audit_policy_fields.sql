ALTER TABLE control_plane.audit_events
  ADD COLUMN IF NOT EXISTS policy_version TEXT;

ALTER TABLE control_plane.audit_events
  ADD COLUMN IF NOT EXISTS input_hash TEXT;
