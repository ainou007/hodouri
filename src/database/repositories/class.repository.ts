import type {
  AcademicYearStatus,
  CreateClassInput,
  CreateLevelInput,
  DatabaseAdapter,
  Level,
  LevelWithCounts,
  SchoolClass,
  SchoolClassSummary,
  UpdateClassInput,
  UpdateLevelInput,
} from '../types';
import { nowIsoString } from '../utils/phone';

function normalizeOptionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function createClassRepository(db: DatabaseAdapter) {
  return {
    async createLevel(input: CreateLevelInput): Promise<Level> {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new Error('Le nom du niveau est obligatoire.');
      }

      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const result = await db.runAsync(
          `INSERT INTO levels (name, code, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?);`,
          [trimmedName, normalizeOptionalText(input.code), input.sort_order ?? 0, now, now]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          ['CREATE', 'levels', String(result.lastInsertRowId), `Niveau créé (${trimmedName})`, now]
        );

        const created = await db.getFirstAsync<Level>(
          'SELECT * FROM levels WHERE id = ?;',
          [result.lastInsertRowId]
        );
        if (!created) {
          throw new Error('Failed to load level after insert.');
        }
        return created;
      });
    },

    async listLevels(): Promise<Level[]> {
      return db.getAllAsync<Level>(
        'SELECT * FROM levels ORDER BY sort_order ASC, name ASC;'
      );
    },

    async listLevelsWithCounts(): Promise<LevelWithCounts[]> {
      return db.getAllAsync<LevelWithCounts>(
        `SELECT
           l.*,
           (SELECT COUNT(*) FROM classes c WHERE c.level_id = l.id) AS classes_count
         FROM levels l
         ORDER BY l.sort_order ASC, l.name ASC;`
      );
    },

    async updateLevel(levelId: number, input: UpdateLevelInput): Promise<Level> {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new Error('Le nom du niveau est obligatoire.');
      }
      const now = nowIsoString();

      return db.withTransactionAsync(async () => {
        const existing = await db.getFirstAsync<Level>(
          'SELECT * FROM levels WHERE id = ?;',
          [levelId]
        );
        if (!existing) {
          throw new Error(`Niveau ${levelId} introuvable.`);
        }

        await db.runAsync(
          `UPDATE levels
           SET name = ?, code = ?, sort_order = ?, updated_at = ?
           WHERE id = ?;`,
          [trimmedName, normalizeOptionalText(input.code), input.sort_order ?? 0, now, levelId]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          ['UPDATE', 'levels', String(levelId), `Niveau mis à jour (${trimmedName})`, now]
        );

        const updated = await db.getFirstAsync<Level>(
          'SELECT * FROM levels WHERE id = ?;',
          [levelId]
        );
        if (!updated) {
          throw new Error('Failed to load level after update.');
        }
        return updated;
      });
    },

    async deleteLevelIfUnused(levelId: number): Promise<void> {
      const now = nowIsoString();
      await db.withTransactionAsync(async () => {
        const level = await db.getFirstAsync<Level>(
          'SELECT * FROM levels WHERE id = ?;',
          [levelId]
        );
        if (!level) {
          throw new Error(`Niveau ${levelId} introuvable.`);
        }

        const usage = await db.getFirstAsync<{ count: number }>(
          'SELECT COUNT(*) AS count FROM classes WHERE level_id = ?;',
          [levelId]
        );
        if ((usage?.count ?? 0) > 0) {
          throw new Error(
            'Impossible de supprimer un niveau déjà associé à une ou plusieurs classes.'
          );
        }

        await db.runAsync('DELETE FROM levels WHERE id = ?;', [levelId]);
        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          ['DELETE', 'levels', String(levelId), `Niveau supprimé (${level.name})`, now]
        );
      });
    },

    async createClass(input: CreateClassInput): Promise<SchoolClass> {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new Error('Le nom de la classe est obligatoire.');
      }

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
          throw new Error('Impossible d’ajouter une classe à une année scolaire archivée.');
        }

        const result = await db.runAsync(
          `INSERT INTO classes
            (academic_year_id, level_id, name, section, capacity, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?);`,
          [
            input.academic_year_id,
            input.level_id,
            trimmedName,
            normalizeOptionalText(input.section),
            input.capacity ?? null,
            now,
            now,
          ]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'CREATE',
            'classes',
            String(result.lastInsertRowId),
            `Classe créée (${trimmedName})`,
            now,
          ]
        );

        const created = await db.getFirstAsync<SchoolClass>(
          'SELECT * FROM classes WHERE id = ?;',
          [result.lastInsertRowId]
        );
        if (!created) {
          throw new Error('Failed to load class after insert.');
        }
        return created;
      });
    },

    async listByAcademicYear(academicYearId: number): Promise<SchoolClass[]> {
      return db.getAllAsync<SchoolClass>(
        'SELECT * FROM classes WHERE academic_year_id = ? ORDER BY name ASC;',
        [academicYearId]
      );
    },

    async listSummariesByAcademicYear(
      academicYearId: number,
      levelId?: number | null
    ): Promise<SchoolClassSummary[]> {
      const baseSql = `
        SELECT
          c.*,
          l.name AS level_name,
          l.code AS level_code,
          ay.name AS academic_year_name,
          (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id) AS enrollments_count,
          (SELECT COUNT(*) FROM attendance_sessions s WHERE s.class_id = c.id) AS attendance_sessions_count
        FROM classes c
        INNER JOIN levels l ON l.id = c.level_id
        INNER JOIN academic_years ay ON ay.id = c.academic_year_id
        WHERE c.academic_year_id = ?
      `;

      if (levelId !== undefined && levelId !== null) {
        return db.getAllAsync<SchoolClassSummary>(
          `${baseSql} AND c.level_id = ? ORDER BY l.sort_order ASC, c.name ASC;`,
          [academicYearId, levelId]
        );
      }

      return db.getAllAsync<SchoolClassSummary>(
        `${baseSql} ORDER BY l.sort_order ASC, c.name ASC;`,
        [academicYearId]
      );
    },

    async updateClass(classId: number, input: UpdateClassInput): Promise<SchoolClass> {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new Error('Le nom de la classe est obligatoire.');
      }

      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const existing = await db.getFirstAsync<SchoolClass & { year_status: AcademicYearStatus }>(
          `SELECT c.*, ay.status AS year_status
           FROM classes c
           INNER JOIN academic_years ay ON ay.id = c.academic_year_id
           WHERE c.id = ?;`,
          [classId]
        );
        if (!existing) {
          throw new Error(`Classe ${classId} introuvable.`);
        }
        if (existing.year_status === 'archived') {
          throw new Error('Impossible de modifier une classe d’une année scolaire archivée.');
        }

        await db.runAsync(
          `UPDATE classes
           SET level_id = ?, name = ?, section = ?, capacity = ?, updated_at = ?
           WHERE id = ?;`,
          [
            input.level_id,
            trimmedName,
            normalizeOptionalText(input.section),
            input.capacity ?? null,
            now,
            classId,
          ]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          ['UPDATE', 'classes', String(classId), `Classe mise à jour (${trimmedName})`, now]
        );

        const updated = await db.getFirstAsync<SchoolClass>(
          'SELECT * FROM classes WHERE id = ?;',
          [classId]
        );
        if (!updated) {
          throw new Error('Failed to load class after update.');
        }
        return updated;
      });
    },

    async deleteClassIfEmpty(classId: number): Promise<void> {
      const now = nowIsoString();
      await db.withTransactionAsync(async () => {
        const existing = await db.getFirstAsync<
          SchoolClass & {
            year_status: AcademicYearStatus;
            enrollments_count: number;
            sessions_count: number;
          }
        >(
          `SELECT
             c.*,
             ay.status AS year_status,
             (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id) AS enrollments_count,
             (SELECT COUNT(*) FROM attendance_sessions s WHERE s.class_id = c.id) AS sessions_count
           FROM classes c
           INNER JOIN academic_years ay ON ay.id = c.academic_year_id
           WHERE c.id = ?;`,
          [classId]
        );
        if (!existing) {
          throw new Error(`Classe ${classId} introuvable.`);
        }
        if (existing.year_status === 'archived') {
          throw new Error('Impossible de supprimer une classe d’une année scolaire archivée.');
        }
        if (existing.enrollments_count > 0 || existing.sessions_count > 0) {
          throw new Error(
            'Impossible de supprimer une classe liée à des inscriptions ou des séances de présence.'
          );
        }

        await db.runAsync('DELETE FROM classes WHERE id = ?;', [classId]);
        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          ['DELETE', 'classes', String(classId), `Classe supprimée (${existing.name})`, now]
        );
      });
    },
  };
}
