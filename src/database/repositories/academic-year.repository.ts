import type { AcademicYear, CreateAcademicYearInput, DatabaseAdapter } from '../types';
import { nowIsoString } from '../utils/phone';

export function createAcademicYearRepository(db: DatabaseAdapter) {
  return {
    async create(input: CreateAcademicYearInput): Promise<AcademicYear> {
      const now = nowIsoString();
      const isCurrent = input.is_current ? 1 : 0;
      const status = input.status ?? (isCurrent ? 'active' : 'planned');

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
          [input.name.trim(), input.start_date, input.end_date, status, isCurrent, now, now]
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
  };
}
