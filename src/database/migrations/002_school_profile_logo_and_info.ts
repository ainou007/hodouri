import type { Migration } from './types';

export const migration002SchoolProfileLogoAndInfo: Migration = {
  version: 2,
  name: '002_school_profile_logo_and_info',
  async up(db) {
    await db.execAsync(`
      ALTER TABLE school_profile ADD COLUMN logo_uri TEXT;
      ALTER TABLE school_profile ADD COLUMN additional_info TEXT;
    `);
  },
};
