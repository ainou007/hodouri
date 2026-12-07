import type { DatabaseAdapter, SchemaVersion } from '../types';
import { nowIsoString } from '../utils/phone';
import { migration001InitialSchema } from './001_initial_schema';
import { migration002SchoolProfileLogoAndInfo } from './002_school_profile_logo_and_info';
import { migration003EnforceClassLevelAndUniqueness } from './003_enforce_class_level_and_uniqueness';
import { migration004StudentPhoto } from './004_student_photo';
import { migration005ParentNameAndAddress } from './005_parent_name_and_address';
import type { Migration } from './types';

export const DEFAULT_MIGRATIONS: readonly Migration[] = [
  migration001InitialSchema,
  migration002SchoolProfileLogoAndInfo,
  migration003EnforceClassLevelAndUniqueness,
  migration004StudentPhoto,
  migration005ParentNameAndAddress,
];

export async function runMigrations(
  db: DatabaseAdapter,
  migrations: readonly Migration[] = DEFAULT_MIGRATIONS
): Promise<readonly SchemaVersion[]> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_versions (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const existing = await db.getAllAsync<SchemaVersion>(
    'SELECT version, name, applied_at FROM schema_versions ORDER BY version ASC;'
  );
  const appliedVersions = new Set(existing.map((row) => row.version));

  const sorted = [...migrations].sort((a, b) => a.version - b.version);

  for (const migration of sorted) {
    if (appliedVersions.has(migration.version)) {
      continue;
    }

    await db.withTransactionAsync(async () => {
      await migration.up(db);
      await db.runAsync(
        'INSERT INTO schema_versions (version, name, applied_at) VALUES (?, ?, ?);',
        [migration.version, migration.name, nowIsoString()]
      );
    });
  }

  return db.getAllAsync<SchemaVersion>(
    'SELECT version, name, applied_at FROM schema_versions ORDER BY version ASC;'
  );
}
