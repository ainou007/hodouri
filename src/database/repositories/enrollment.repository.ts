import type {
  AcademicYearStatus,
  CreateEnrollmentInput,
  DatabaseAdapter,
  Enrollment,
  EnrollmentDetail,
  TransferStudentInput,
} from '../types';
import { nowIsoString } from '../utils/phone';

export function createEnrollmentRepository(db: DatabaseAdapter) {
  return {
    async create(input: CreateEnrollmentInput): Promise<Enrollment> {
      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const year = await db.getFirstAsync<{ id: number; status: AcademicYearStatus }>(
          'SELECT id, status FROM academic_years WHERE id = ?;',
          [input.academic_year_id]
        );
        if (!year) {
          throw new Error('Année scolaire introuvable.');
        }
        if (year.status === 'archived') {
          throw new Error(
            'Impossible d’inscrire un élève dans une année scolaire archivée.'
          );
        }

        const existingActive = await db.getFirstAsync<Enrollment>(
          `SELECT * FROM enrollments
           WHERE student_id = ? AND academic_year_id = ? AND status = 'active';`,
          [input.student_id, input.academic_year_id]
        );
        if (existingActive && (input.status ?? 'active') === 'active') {
          throw new Error(
            'L’élève possède déjà une inscription active pour cette année scolaire. Utilisez le transfert de classe.'
          );
        }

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

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'ENROLL',
            'enrollments',
            String(result.lastInsertRowId),
            `Inscription créée (élève #${input.student_id}, classe #${input.class_id})`,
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
      });
    },

    async transferStudent(input: TransferStudentInput): Promise<Enrollment> {
      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const year = await db.getFirstAsync<{ id: number; status: AcademicYearStatus }>(
          'SELECT id, status FROM academic_years WHERE id = ?;',
          [input.academic_year_id]
        );
        if (!year) {
          throw new Error('Année scolaire introuvable.');
        }
        if (year.status === 'archived') {
          throw new Error(
            'Impossible de transférer un élève dans une année scolaire archivée.'
          );
        }

        const current = await db.getFirstAsync<Enrollment>(
          'SELECT * FROM enrollments WHERE id = ? AND student_id = ?;',
          [input.from_enrollment_id, input.student_id]
        );
        if (!current) {
          throw new Error('Inscription source introuvable pour cet élève.');
        }
        if (current.status !== 'active') {
          throw new Error('Seule une inscription active peut être transférée.');
        }
        if (current.academic_year_id !== input.academic_year_id) {
          throw new Error(
            'Le transfert doit s’effectuer vers une classe de la même année scolaire.'
          );
        }
        if (current.class_id === input.to_class_id) {
          throw new Error('La classe de destination doit être différente de la classe actuelle.');
        }

        await db.runAsync(
          `UPDATE enrollments
           SET status = 'transferred', left_at = ?, updated_at = ?
           WHERE id = ?;`,
          [input.transferred_at, now, current.id]
        );

        const existingTarget = await db.getFirstAsync<Enrollment>(
          `SELECT * FROM enrollments
           WHERE student_id = ? AND class_id = ? AND academic_year_id = ?;`,
          [input.student_id, input.to_class_id, input.academic_year_id]
        );

        let targetId: number;
        if (existingTarget) {
          await db.runAsync(
            `UPDATE enrollments
             SET status = 'active', enrolled_at = ?, left_at = NULL, updated_at = ?
             WHERE id = ?;`,
            [input.transferred_at, now, existingTarget.id]
          );
          targetId = existingTarget.id;
        } else {
          const inserted = await db.runAsync(
            `INSERT INTO enrollments
              (student_id, class_id, academic_year_id, enrolled_at, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, 'active', ?, ?);`,
            [
              input.student_id,
              input.to_class_id,
              input.academic_year_id,
              input.transferred_at,
              now,
              now,
            ]
          );
          targetId = inserted.lastInsertRowId;
        }

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'TRANSFER',
            'enrollments',
            String(targetId),
            `Transfert élève #${input.student_id} de classe #${current.class_id} vers classe #${input.to_class_id}`,
            now,
          ]
        );

        const nextEnrollment = await db.getFirstAsync<Enrollment>(
          'SELECT * FROM enrollments WHERE id = ?;',
          [targetId]
        );
        if (!nextEnrollment) {
          throw new Error('Failed to load transferred enrollment.');
        }
        return nextEnrollment;
      });
    },

    async listByStudent(studentId: number): Promise<Enrollment[]> {
      return db.getAllAsync<Enrollment>(
        'SELECT * FROM enrollments WHERE student_id = ? ORDER BY enrolled_at DESC, id DESC;',
        [studentId]
      );
    },

    async listDetailsByStudent(studentId: number): Promise<EnrollmentDetail[]> {
      return db.getAllAsync<EnrollmentDetail>(
        `SELECT
           e.*,
           c.name AS class_name,
           l.name AS level_name,
           ay.name AS academic_year_name,
           ay.status AS academic_year_status,
           (SELECT COUNT(*) FROM attendance_records ar WHERE ar.enrollment_id = e.id) AS attendance_records_count
         FROM enrollments e
         INNER JOIN classes c ON c.id = e.class_id
         INNER JOIN levels l ON l.id = c.level_id
         INNER JOIN academic_years ay ON ay.id = e.academic_year_id
         WHERE e.student_id = ?
         ORDER BY ay.start_date DESC, e.enrolled_at DESC, e.id DESC;`,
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
