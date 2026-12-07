import type { DatabaseAdapter, SchoolProfile, UpsertSchoolProfileInput } from '../types';
import { nowIsoString } from '../utils/phone';

export function createSchoolProfileRepository(db: DatabaseAdapter) {
  return {
    async get(): Promise<SchoolProfile | null> {
      return db.getFirstAsync<SchoolProfile>(
        'SELECT * FROM school_profile WHERE id = 1;'
      );
    },

    async upsert(input: UpsertSchoolProfileInput): Promise<SchoolProfile> {
      const now = nowIsoString();
      await db.runAsync(
        `INSERT INTO school_profile
          (id, name, code, address, phone, email, director_name, academic_calendar_note, created_at, updated_at)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          code = excluded.code,
          address = excluded.address,
          phone = excluded.phone,
          email = excluded.email,
          director_name = excluded.director_name,
          academic_calendar_note = excluded.academic_calendar_note,
          updated_at = excluded.updated_at;`,
        [
          input.name.trim(),
          input.code ?? null,
          input.address ?? null,
          input.phone ?? null,
          input.email ?? null,
          input.director_name ?? null,
          input.academic_calendar_note ?? null,
          now,
          now,
        ]
      );

      const saved = await this.get();
      if (!saved) {
        throw new Error('Failed to load school_profile after upsert.');
      }
      return saved;
    },
  };
}
