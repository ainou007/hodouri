import { V1_SCHEMA_SQL } from '../schema/v1';
import type { Migration } from './types';

export const migration001InitialSchema: Migration = {
  version: 1,
  name: '001_initial_schema',
  async up(db) {
    await db.execAsync(V1_SCHEMA_SQL);
  },
};
