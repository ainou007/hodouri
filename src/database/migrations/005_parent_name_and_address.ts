import type { Migration } from './types';

export const migration005ParentNameAndAddress: Migration = {
  version: 5,
  name: '005_parent_name_and_address',
  async up(db) {
    await db.execAsync(`
      ALTER TABLE parents ADD COLUMN first_name TEXT;
      ALTER TABLE parents ADD COLUMN last_name TEXT;
      ALTER TABLE parents ADD COLUMN address TEXT;
    `);
  },
};
