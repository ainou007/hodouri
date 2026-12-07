export {
  closeDatabase,
  createExpoSQLiteAdapter,
  DEFAULT_DATABASE_NAME,
  getDatabase,
  initializeDatabase,
} from './client';
export { migration001InitialSchema } from './migrations/001_initial_schema';
export { migration002SchoolProfileLogoAndInfo } from './migrations/002_school_profile_logo_and_info';
export { migration003EnforceClassLevelAndUniqueness } from './migrations/003_enforce_class_level_and_uniqueness';
export { migration004StudentPhoto } from './migrations/004_student_photo';
export { migration005ParentNameAndAddress } from './migrations/005_parent_name_and_address';
export { DEFAULT_MIGRATIONS, runMigrations } from './migrations/runner';
export type { Migration } from './migrations/types';
export { createAcademicYearRepository } from './repositories/academic-year.repository';
export { createAttendanceRepository } from './repositories/attendance.repository';
export { createClassRepository } from './repositories/class.repository';
export {
  createMessageLogRepository,
  createSystemRepository,
} from './repositories/communication-and-system.repository';
export { createEnrollmentRepository } from './repositories/enrollment.repository';
export { createSchoolProfileRepository } from './repositories/school-profile.repository';
export { createStudentParentRepository } from './repositories/student-parent.repository';
export { V1_SCHEMA_SQL } from './schema/v1';
export { seedDefaultData } from './seed/default-data';
export type * from './types';
export { normalizePhoneNumber, nowIsoString } from './utils/phone';
