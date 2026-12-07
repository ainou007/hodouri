import type { Migration } from './types';

export const migration003EnforceClassLevelAndUniqueness: Migration = {
  version: 3,
  name: '003_enforce_class_level_and_uniqueness',
  async up(db) {
    await db.execAsync(`
      CREATE TABLE classes_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        academic_year_id INTEGER NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
        level_id INTEGER NOT NULL REFERENCES levels(id) ON DELETE RESTRICT,
        name TEXT NOT NULL CHECK (length(trim(name)) > 0),
        section TEXT,
        capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (academic_year_id, level_id, name),
        UNIQUE (id, academic_year_id)
      );

      INSERT INTO classes_new (id, academic_year_id, level_id, name, section, capacity, created_at, updated_at)
      SELECT id, academic_year_id, level_id, name, section, capacity, created_at, updated_at
      FROM classes
      WHERE level_id IS NOT NULL;

      DROP TABLE classes;
      ALTER TABLE classes_new RENAME TO classes;

      CREATE INDEX IF NOT EXISTS idx_classes_academic_year
        ON classes(academic_year_id);

      CREATE INDEX IF NOT EXISTS idx_classes_level
        ON classes(level_id);
    `);
  },
};
