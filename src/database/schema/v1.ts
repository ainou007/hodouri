export const V1_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS schema_versions (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS school_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  code TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  director_name TEXT,
  academic_calendar_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS academic_years (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE CHECK (length(trim(name)) > 0),
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'archived')),
  is_current INTEGER NOT NULL DEFAULT 0 CHECK (is_current IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (start_date < end_date)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_academic_years_single_current
  ON academic_years(is_current)
  WHERE is_current = 1;

CREATE TABLE IF NOT EXISTS levels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE CHECK (length(trim(name)) > 0),
  code TEXT UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  academic_year_id INTEGER NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  level_id INTEGER REFERENCES levels(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  section TEXT,
  capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (academic_year_id, name),
  UNIQUE (id, academic_year_id)
);

CREATE INDEX IF NOT EXISTS idx_classes_academic_year
  ON classes(academic_year_id);

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_code TEXT UNIQUE,
  first_name TEXT NOT NULL CHECK (length(trim(first_name)) > 0),
  last_name TEXT NOT NULL CHECK (length(trim(last_name)) > 0),
  date_of_birth TEXT,
  gender TEXT CHECK (gender IS NULL OR gender IN ('male', 'female', 'other')),
  notes TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_students_name
  ON students(last_name, first_name);

CREATE TABLE IF NOT EXISTS parents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) > 0),
  phone_raw TEXT NOT NULL CHECK (length(trim(phone_raw)) > 0),
  phone_normalized TEXT NOT NULL UNIQUE CHECK (length(trim(phone_normalized)) > 0),
  email TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_parents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  parent_id INTEGER NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL CHECK (relationship IN ('father', 'mother', 'guardian')),
  is_primary_contact INTEGER NOT NULL DEFAULT 0 CHECK (is_primary_contact IN (0, 1)),
  receives_notifications INTEGER NOT NULL DEFAULT 1 CHECK (receives_notifications IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (student_id, parent_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_student_parents_single_primary
  ON student_parents(student_id)
  WHERE is_primary_contact = 1;

CREATE INDEX IF NOT EXISTS idx_student_parents_parent
  ON student_parents(parent_id);

CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  class_id INTEGER NOT NULL,
  academic_year_id INTEGER NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  enrolled_at TEXT NOT NULL,
  left_at TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'transferred', 'completed', 'withdrawn')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (class_id, academic_year_id) REFERENCES classes(id, academic_year_id) ON DELETE RESTRICT,
  UNIQUE (student_id, class_id, academic_year_id)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_student_year
  ON enrollments(student_id, academic_year_id);

CREATE INDEX IF NOT EXISTS idx_enrollments_class
  ON enrollments(class_id);

CREATE TABLE IF NOT EXISTS attendance_statuses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE CHECK (length(trim(code)) > 0),
  label TEXT NOT NULL CHECK (length(trim(label)) > 0),
  color_token TEXT NOT NULL,
  counts_as_absent INTEGER NOT NULL DEFAULT 0 CHECK (counts_as_absent IN (0, 1)),
  is_system INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0, 1)),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE RESTRICT,
  session_date TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('daily', 'half_day', 'session', 'entry_exit')),
  period_key TEXT NOT NULL DEFAULT 'default' CHECK (length(trim(period_key)) > 0),
  label TEXT,
  starts_at TEXT,
  ends_at TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (class_id, session_date, mode, period_key)
);

CREATE INDEX IF NOT EXISTS idx_attendance_sessions_class_date
  ON attendance_sessions(class_id, session_date);

CREATE TABLE IF NOT EXISTS attendance_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attendance_session_id INTEGER NOT NULL REFERENCES attendance_sessions(id) ON DELETE RESTRICT,
  enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE RESTRICT,
  status_id INTEGER NOT NULL REFERENCES attendance_statuses(id) ON DELETE RESTRICT,
  arrival_time TEXT,
  departure_time TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (attendance_session_id, enrollment_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_records_enrollment
  ON attendance_records(enrollment_id);

CREATE TABLE IF NOT EXISTS justifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attendance_record_id INTEGER NOT NULL REFERENCES attendance_records(id) ON DELETE RESTRICT,
  parent_id INTEGER REFERENCES parents(id) ON DELETE SET NULL,
  reason TEXT NOT NULL CHECK (length(trim(reason)) > 0),
  document_uri TEXT,
  review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending', 'approved', 'rejected')),
  review_notes TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_justifications_record
  ON justifications(attendance_record_id);

CREATE TABLE IF NOT EXISTS message_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
  parent_id INTEGER REFERENCES parents(id) ON DELETE SET NULL,
  attendance_record_id INTEGER REFERENCES attendance_records(id) ON DELETE SET NULL,
  phone_normalized TEXT NOT NULL CHECK (length(trim(phone_normalized)) > 0),
  message_body TEXT NOT NULL CHECK (length(trim(message_body)) > 0),
  status TEXT NOT NULL CHECK (status IN ('prepared', 'opened')),
  prepared_at TEXT NOT NULL,
  opened_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_message_logs_student
  ON message_logs(student_id);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY CHECK (length(trim(key)) > 0),
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
  ON audit_logs(entity_type, entity_id);

CREATE TABLE IF NOT EXISTS app_activation (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  activation_type TEXT NOT NULL CHECK (activation_type IN ('LIFETIME', 'THREE_MONTHS')),
  device_id TEXT NOT NULL CHECK (length(trim(device_id)) > 0),
  activation_code TEXT NOT NULL CHECK (length(trim(activation_code)) > 0),
  signature TEXT NOT NULL CHECK (length(trim(signature)) > 0),
  activated_at TEXT NOT NULL,
  expires_at TEXT,
  last_verified_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;
