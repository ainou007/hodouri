import type {
  AcademicYear,
  AcademicYearStatus,
  AcademicYearSummary,
  CreateAcademicYearInput,
  DatabaseAdapter,
  UpdateAcademicYearInput,
} from '../types';
import { nowIsoString } from '../utils/phone';

const SUMMARY_SELECT_SQL = `
  SELECT
    ay.*,
    (SELECT COUNT(*) FROM classes c WHERE c.academic_year_id = ay.id) AS classes_count,
    (SELECT COUNT(*) FROM enrollments e WHERE e.academic_year_id = ay.id) AS enrollments_count,
    (SELECT COUNT(*)
     FROM attendance_sessions s
     INNER JOIN classes c ON c.id = s.class_id
     WHERE c.academic_year_id = ay.id) AS attendance_sessions_count,
    (SELECT COUNT(*)
     FROM attendance_records ar
     INNER JOIN attendance_sessions s ON s.id = ar.attendance_session_id
     INNER JOIN classes c ON c.id = s.class_id
     WHERE c.academic_year_id = ay.id) AS attendance_records_count
  FROM academic_years ay
`;

export function createAcademicYearRepository(db: DatabaseAdapter) {
  return {
    async create(input: CreateAcademicYearInput): Promise<AcademicYear> {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new Error('Le nom de l’année scolaire est obligatoire.');
      }
      if (input.start_date >= input.end_date) {
        throw new Error('La date de fin doit être postérieure à la date de début.');
      }

      const now = nowIsoString();
      const isCurrent = input.is_current ? 1 : 0;
      const status: AcademicYearStatus =
        input.status ?? (isCurrent ? 'active' : 'planned');

      if (isCurrent === 1 && status === 'archived') {
        throw new Error('Une année scolaire archivée ne peut pas être définie comme courante.');
      }

      return db.withTransactionAsync(async () => {
        if (isCurrent === 1) {
          await db.runAsync(
            'UPDATE academic_years SET is_current = 0, updated_at = ? WHERE is_current = 1;',
            [now]
          );
        }

        const result = await db.runAsync(
          `INSERT INTO academic_years
            (name, start_date, end_date, status, is_current, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?);`,
          [trimmedName, input.start_date, input.end_date, status, isCurrent, now, now]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'CREATE',
            'academic_years',
            String(result.lastInsertRowId),
            `Année scolaire créée (${trimmedName})`,
            now,
          ]
        );

        const created = await db.getFirstAsync<AcademicYear>(
          'SELECT * FROM academic_years WHERE id = ?;',
          [result.lastInsertRowId]
        );
        if (!created) {
          throw new Error('Failed to load academic year after insert.');
        }
        return created;
      });
    },

    async getById(academicYearId: number): Promise<AcademicYear | null> {
      return db.getFirstAsync<AcademicYear>(
        'SELECT * FROM academic_years WHERE id = ?;',
        [academicYearId]
      );
    },

    async getSummaryById(academicYearId: number): Promise<AcademicYearSummary | null> {
      return db.getFirstAsync<AcademicYearSummary>(
        `${SUMMARY_SELECT_SQL} WHERE ay.id = ?;`,
        [academicYearId]
      );
    },

    async getCurrent(): Promise<AcademicYear | null> {
      return db.getFirstAsync<AcademicYear>(
        'SELECT * FROM academic_years WHERE is_current = 1;'
      );
    },

    async listAll(): Promise<AcademicYear[]> {
      return db.getAllAsync<AcademicYear>(
        'SELECT * FROM academic_years ORDER BY start_date DESC;'
      );
    },

    async listAllWithCounts(): Promise<AcademicYearSummary[]> {
      return db.getAllAsync<AcademicYearSummary>(
        `${SUMMARY_SELECT_SQL} ORDER BY ay.start_date DESC;`
      );
    },

    async update(
      academicYearId: number,
      input: UpdateAcademicYearInput
    ): Promise<AcademicYear> {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new Error('Le nom de l’année scolaire est obligatoire.');
      }
      if (input.start_date >= input.end_date) {
        throw new Error('La date de fin doit être postérieure à la date de début.');
      }

      const now = nowIsoString();

      return db.withTransactionAsync(async () => {
        const existing = await db.getFirstAsync<AcademicYear>(
          'SELECT * FROM academic_years WHERE id = ?;',
          [academicYearId]
        );
        if (!existing) {
          throw new Error(`Année scolaire ${academicYearId} introuvable.`);
        }
        if (existing.is_current === 1 && input.status === 'archived') {
          throw new Error(
            'Impossible d’archiver l’année scolaire courante. Définissez d’abord une autre année courante.'
          );
        }

        await db.runAsync(
          `UPDATE academic_years
           SET name = ?, start_date = ?, end_date = ?, status = ?, updated_at = ?
           WHERE id = ?;`,
          [trimmedName, input.start_date, input.end_date, input.status, now, academicYearId]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'UPDATE',
            'academic_years',
            String(academicYearId),
            `Année scolaire mise à jour (${trimmedName})`,
            now,
          ]
        );

        const updated = await db.getFirstAsync<AcademicYear>(
          'SELECT * FROM academic_years WHERE id = ?;',
          [academicYearId]
        );
        if (!updated) {
          throw new Error('Failed to load academic year after update.');
        }
        return updated;
      });
    },

    async setCurrent(academicYearId: number): Promise<AcademicYear> {
      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const target = await db.getFirstAsync<AcademicYear>(
          'SELECT * FROM academic_years WHERE id = ?;',
          [academicYearId]
        );
        if (!target) {
          throw new Error(`Academic year ${academicYearId} not found.`);
        }

        await db.runAsync(
          'UPDATE academic_years SET is_current = 0, updated_at = ? WHERE is_current = 1;',
          [now]
        );
        await db.runAsync(
          "UPDATE academic_years SET is_current = 1, status = 'active', updated_at = ? WHERE id = ?;",
          [now, academicYearId]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'SET_CURRENT',
            'academic_years',
            String(academicYearId),
            `Année scolaire définie comme courante (${target.name})`,
            now,
          ]
        );

        const updated = await db.getFirstAsync<AcademicYear>(
          'SELECT * FROM academic_years WHERE id = ?;',
          [academicYearId]
        );
        if (!updated) {
          throw new Error('Failed to load academic year after setting current.');
        }
        return updated;
      });
    },

    async archive(academicYearId: number): Promise<AcademicYear> {
      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const target = await db.getFirstAsync<AcademicYear>(
          'SELECT * FROM academic_years WHERE id = ?;',
          [academicYearId]
        );
        if (!target) {
          throw new Error(`Année scolaire ${academicYearId} introuvable.`);
        }
        if (target.is_current === 1) {
          throw new Error(
            'Impossible d’archiver l’année scolaire courante. Choisissez une autre année courante d’abord.'
          );
        }

        await db.runAsync(
          "UPDATE academic_years SET status = 'archived', updated_at = ? WHERE id = ?;",
          [now, academicYearId]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'ARCHIVE',
            'academic_years',
            String(academicYearId),
            `Année scolaire archivée (${target.name})`,
            now,
          ]
        );

        const updated = await db.getFirstAsync<AcademicYear>(
          'SELECT * FROM academic_years WHERE id = ?;',
          [academicYearId]
        );
        if (!updated) {
          throw new Error('Failed to load academic year after archive.');
        }
        return updated;
      });
    },

    async deleteIfEmpty(academicYearId: number): Promise<void> {
      const now = nowIsoString();
      await db.withTransactionAsync(async () => {
        const summary = await this.getSummaryById(academicYearId);
        if (!summary) {
          throw new Error(`Année scolaire ${academicYearId} introuvable.`);
        }
        if (summary.is_current === 1) {
          throw new Error('Impossible de supprimer l’année scolaire courante.');
        }
        if (summary.classes_count > 0 || summary.enrollments_count > 0) {
          throw new Error(
            'Impossible de supprimer une année scolaire contenant des classes, inscriptions ou présences historiques.'
          );
        }

        await db.runAsync('DELETE FROM academic_years WHERE id = ?;', [academicYearId]);
        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'DELETE',
            'academic_years',
            String(academicYearId),
            `Année scolaire supprimée (${summary.name})`,
            now,
          ]
        );
      });
    },
  };
}
