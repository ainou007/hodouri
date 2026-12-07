export type SQLiteBindPrimitive = string | number | null | Uint8Array;

export interface SQLiteRunResult {
  changes: number;
  lastInsertRowId: number;
}

export interface DatabaseAdapter {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: readonly SQLiteBindPrimitive[]): Promise<SQLiteRunResult>;
  getFirstAsync<T>(sql: string, params?: readonly SQLiteBindPrimitive[]): Promise<T | null>;
  getAllAsync<T>(sql: string, params?: readonly SQLiteBindPrimitive[]): Promise<T[]>;
  withTransactionAsync<T>(task: () => Promise<T>): Promise<T>;
  closeAsync(): Promise<void>;
}

export interface SchemaVersion {
  version: number;
  name: string;
  applied_at: string;
}

export interface SchoolProfile {
  id: 1;
  name: string;
  code: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  director_name: string | null;
  academic_calendar_note: string | null;
  logo_uri: string | null;
  additional_info: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpsertSchoolProfileInput {
  name: string;
  code?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  director_name?: string | null;
  academic_calendar_note?: string | null;
  logo_uri?: string | null;
  additional_info?: string | null;
}

export type AcademicYearStatus = 'planned' | 'active' | 'archived';

export interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  status: AcademicYearStatus;
  is_current: number;
  created_at: string;
  updated_at: string;
}

export interface CreateAcademicYearInput {
  name: string;
  start_date: string;
  end_date: string;
  status?: AcademicYearStatus;
  is_current?: boolean;
}

export interface UpdateAcademicYearInput {
  name: string;
  start_date: string;
  end_date: string;
  status: AcademicYearStatus;
}

export interface AcademicYearSummary extends AcademicYear {
  classes_count: number;
  enrollments_count: number;
  attendance_sessions_count: number;
  attendance_records_count: number;
}

export interface Level {
  id: number;
  name: string;
  code: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CreateLevelInput {
  name: string;
  code?: string | null;
  sort_order?: number;
}

export interface UpdateLevelInput {
  name: string;
  code?: string | null;
  sort_order?: number;
}

export interface LevelWithCounts extends Level {
  classes_count: number;
}

export interface SchoolClass {
  id: number;
  academic_year_id: number;
  level_id: number;
  name: string;
  section: string | null;
  capacity: number | null;
  created_at: string;
  updated_at: string;
}

export interface CreateClassInput {
  academic_year_id: number;
  level_id: number;
  name: string;
  section?: string | null;
  capacity?: number | null;
}

export interface UpdateClassInput {
  level_id: number;
  name: string;
  section?: string | null;
  capacity?: number | null;
}

export interface SchoolClassSummary extends SchoolClass {
  level_name: string;
  level_code: string | null;
  academic_year_name: string;
  enrollments_count: number;
  attendance_sessions_count: number;
}

export type StudentGender = 'male' | 'female' | 'other';

export interface Student {
  id: number;
  student_code: string | null;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  gender: StudentGender | null;
  photo_uri: string | null;
  notes: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface CreateStudentInput {
  student_code?: string | null;
  first_name: string;
  last_name: string;
  date_of_birth?: string | null;
  gender?: StudentGender | null;
  photo_uri?: string | null;
  notes?: string | null;
  is_active?: boolean;
}

export interface UpdateStudentInput {
  student_code?: string | null;
  first_name: string;
  last_name: string;
  date_of_birth?: string | null;
  gender?: StudentGender | null;
  photo_uri?: string | null;
  notes?: string | null;
  is_active?: boolean;
}

export interface StudentListFilter {
  search?: string;
  academicYearId?: number | null;
  levelId?: number | null;
  classId?: number | null;
  includeArchived?: boolean;
}

export interface StudentListItem extends Student {
  enrollment_id: number | null;
  enrollment_status: EnrollmentStatus | null;
  class_id: number | null;
  class_name: string | null;
  level_name: string | null;
  academic_year_id: number | null;
  academic_year_name: string | null;
  enrollments_count: number;
  parents_count: number;
}

export interface Parent {
  id: number;
  full_name: string;
  first_name: string | null;
  last_name: string | null;
  phone_raw: string;
  phone_normalized: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateParentInput {
  full_name?: string;
  first_name?: string | null;
  last_name?: string | null;
  phone: string;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
}

export interface UpdateParentInput {
  full_name?: string;
  first_name?: string | null;
  last_name?: string | null;
  phone: string;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
}

export interface ParentListItem extends Parent {
  students_count: number;
  justifications_count: number;
  messages_count: number;
  student_names: string | null;
}

export interface UpdateStudentParentLinkInput {
  relationship: ParentRelationship;
  is_primary_contact: boolean;
  receives_notifications: boolean;
}

export type ParentRelationship = 'father' | 'mother' | 'guardian';

export interface StudentParent {
  id: number;
  student_id: number;
  parent_id: number;
  relationship: ParentRelationship;
  is_primary_contact: number;
  receives_notifications: number;
  created_at: string;
  updated_at: string;
}

export interface LinkStudentParentInput {
  student_id: number;
  parent_id: number;
  relationship: ParentRelationship;
  is_primary_contact?: boolean;
  receives_notifications?: boolean;
}

export type EnrollmentStatus = 'active' | 'transferred' | 'completed' | 'withdrawn';

export interface Enrollment {
  id: number;
  student_id: number;
  class_id: number;
  academic_year_id: number;
  enrolled_at: string;
  left_at: string | null;
  status: EnrollmentStatus;
  created_at: string;
  updated_at: string;
}

export interface CreateEnrollmentInput {
  student_id: number;
  class_id: number;
  academic_year_id: number;
  enrolled_at: string;
  status?: EnrollmentStatus;
}

export interface TransferStudentInput {
  student_id: number;
  from_enrollment_id: number;
  to_class_id: number;
  academic_year_id: number;
  transferred_at: string;
}

export interface EnrollmentDetail extends Enrollment {
  class_name: string;
  level_name: string;
  academic_year_name: string;
  academic_year_status: AcademicYearStatus;
  attendance_records_count: number;
}

export interface AttendanceStatus {
  id: number;
  code: string;
  label: string;
  color_token: string;
  counts_as_absent: number;
  is_system: number;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CreateAttendanceStatusInput {
  code: string;
  label: string;
  color_token: string;
  counts_as_absent?: boolean;
  is_active?: boolean;
  sort_order?: number;
}

export type AttendanceMode = 'daily' | 'half_day' | 'session' | 'entry_exit';

export interface AttendanceSession {
  id: number;
  class_id: number;
  session_date: string;
  mode: AttendanceMode;
  period_key: string;
  label: string | null;
  starts_at: string | null;
  ends_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAttendanceSessionInput {
  class_id: number;
  session_date: string;
  mode: AttendanceMode;
  period_key?: string;
  label?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  notes?: string | null;
}

export interface AttendanceRecord {
  id: number;
  attendance_session_id: number;
  enrollment_id: number;
  status_id: number;
  arrival_time: string | null;
  departure_time: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAttendanceRecordInput {
  attendance_session_id: number;
  enrollment_id: number;
  status_id: number;
  arrival_time?: string | null;
  departure_time?: string | null;
  notes?: string | null;
}

export type JustificationReviewStatus = 'pending' | 'approved' | 'rejected';

export interface Justification {
  id: number;
  attendance_record_id: number;
  parent_id: number | null;
  reason: string;
  document_uri: string | null;
  review_status: JustificationReviewStatus;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateJustificationInput {
  attendance_record_id: number;
  parent_id?: number | null;
  reason: string;
  document_uri?: string | null;
}

export type MessageLogStatus = 'prepared' | 'opened';

export interface MessageLog {
  id: number;
  student_id: number | null;
  parent_id: number | null;
  attendance_record_id: number | null;
  phone_normalized: string;
  message_body: string;
  status: MessageLogStatus;
  prepared_at: string;
  opened_at: string | null;
}

export interface CreateMessageLogInput {
  student_id?: number | null;
  parent_id?: number | null;
  attendance_record_id?: number | null;
  phone_normalized: string;
  message_body: string;
}

export interface AppSetting {
  key: string;
  value: string;
  updated_at: string;
}

export interface AuditLog {
  id: number;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
}

export type ActivationType = 'LIFETIME' | 'THREE_MONTHS';

export interface AppActivation {
  id: 1;
  activation_type: ActivationType;
  device_id: string;
  activation_code: string;
  signature: string;
  activated_at: string;
  expires_at: string | null;
  last_verified_at: string;
  created_at: string;
  updated_at: string;
}

export interface SaveAppActivationInput {
  activation_type: ActivationType;
  device_id: string;
  activation_code: string;
  signature: string;
  activated_at: string;
  expires_at?: string | null;
  last_verified_at: string;
}
