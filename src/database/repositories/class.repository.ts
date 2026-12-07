import type {
  CreateClassInput,
  CreateLevelInput,
  DatabaseAdapter,
  Level,
  SchoolClass,
} from '../types';
import { nowIsoString } from '../utils/phone';

export function createClassRepository(db: DatabaseAdapter) {
  return {
    async createLevel(input: CreateLevelInput): Promise<Level> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO levels (name, code, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?);`,
        [input.name.trim(), input.code ?? null, input.sort_order ?? 0, now, now]
      );
      const created = await db.getFirstAsync<Level>(
        'SELECT * FROM levels WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load level after insert.');
      }
      return created;
    },

    async listLevels(): Promise<Level[]> {
      return db.getAllAsync<Level>(
        'SELECT * FROM levels ORDER BY sort_order ASC, name ASC;'
      );
    },

    async createClass(input: CreateClassInput): Promise<SchoolClass> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO classes
          (academic_year_id, level_id, name, section, capacity, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          input.academic_year_id,
          input.level_id ?? null,
          input.name.trim(),
          input.section ?? null,
          input.capacity ?? null,
          now,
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
    },

    async listByAcademicYear(academicYearId: number): Promise<SchoolClass[]> {
      return db.getAllAsync<SchoolClass>(
        'SELECT * FROM classes WHERE academic_year_id = ? ORDER BY name ASC;',
        [academicYearId]
      );
    },
  };
}
