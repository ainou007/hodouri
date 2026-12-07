import type { Migration } from './types';

export const migration004StudentPhoto: Migration = {
  version: 4,
  name: '004_student_photo',
  async up(db) {
    await db.execAsync(`
      ALTER TABLE students ADD COLUMN photo_uri TEXT;
    `);
  },
};
