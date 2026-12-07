import type { CreateEnrollmentInput, DatabaseAdapter, Enrollment } from '../types';
import { nowIsoString } from '../utils/phone';

export function createEnrollmentRepository(db: DatabaseAdapter) {
  return {
    async create(input: CreateEnrollmentInput): Promise<Enrollment> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO enrollments
          (student_id, class_id, academic_year_id, enrolled_at, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          input.student_id,
          input.class_id,
          input.academic_year_id,
          input.enrolled_at,
          input.status ?? 'active',
          now,
          now,
        ]
      );
      const created = await db.getFirstAsync<Enrollment>(
        'SELECT * FROM enrollments WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load enrollment after insert.');
      }
      return created;
    },

    async listByStudent(studentId: number): Promise<Enrollment[]> {
      return db.getAllAsync<Enrollment>(
        'SELECT * FROM enrollments WHERE student_id = ? ORDER BY enrolled_at DESC;',
        [studentId]
      );
    },

    async listByClass(classId: number): Promise<Enrollment[]> {
      return db.getAllAsync<Enrollment>(
        'SELECT * FROM enrollments WHERE class_id = ? ORDER BY id ASC;',
        [classId]
      );
    },
  };
}
