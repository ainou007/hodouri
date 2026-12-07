import type { DatabaseAdapter, SchoolProfile, UpsertSchoolProfileInput } from '../types';
import { nowIsoString } from '../utils/phone';

function normalizeOptionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function createSchoolProfileRepository(db: DatabaseAdapter) {
  return {
    async get(): Promise<SchoolProfile | null> {
      return db.getFirstAsync<SchoolProfile>(
        'SELECT * FROM school_profile WHERE id = 1;'
      );
    },

    async upsert(input: UpsertSchoolProfileInput): Promise<SchoolProfile> {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new Error('Le nom de l’établissement est obligatoire.');
      }

      const now = nowIsoString();

      return db.withTransactionAsync(async () => {
        await db.runAsync(
          `INSERT INTO school_profile
            (id, name, code, address, phone, email, director_name, academic_calendar_note, logo_uri, additional_info, created_at, updated_at)
           VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            code = excluded.code,
            address = excluded.address,
            phone = excluded.phone,
            email = excluded.email,
            director_name = excluded.director_name,
            academic_calendar_note = excluded.academic_calendar_note,
            logo_uri = excluded.logo_uri,
            additional_info = excluded.additional_info,
            updated_at = excluded.updated_at;`,
          [
            trimmedName,
            normalizeOptionalText(input.code),
            normalizeOptionalText(input.address),
            normalizeOptionalText(input.phone),
            normalizeOptionalText(input.email),
            normalizeOptionalText(input.director_name),
            normalizeOptionalText(input.academic_calendar_note),
            normalizeOptionalText(input.logo_uri),
            normalizeOptionalText(input.additional_info),
            now,
            now,
          ]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          ['UPSERT', 'school_profile', '1', `Profil de l'établissement mis à jour (${trimmedName})`, now]
        );

        const saved = await this.get();
        if (!saved) {
          throw new Error('Failed to load school_profile after upsert.');
        }
        return saved;
      });
    },
  };
}
