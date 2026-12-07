import { DatabaseSync } from 'node:sqlite';

import type { DatabaseAdapter, SQLiteBindPrimitive, SQLiteRunResult } from '../types';

/**
 * In-memory Node 24 SQLite adapter for running real SQLite integration tests.
 */
export function createNodeSQLiteAdapter(): DatabaseAdapter {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');

  return {
    async execAsync(sql: string): Promise<void> {
      db.exec(sql);
    },
    async runAsync(
      sql: string,
      params: readonly SQLiteBindPrimitive[] = []
    ): Promise<SQLiteRunResult> {
      const stmt = db.prepare(sql);
      const result = stmt.run(...params);
      return {
        changes: Number(result.changes),
        lastInsertRowId: Number(result.lastInsertRowid),
      };
    },
    async getFirstAsync<T>(
      sql: string,
      params: readonly SQLiteBindPrimitive[] = []
    ): Promise<T | null> {
      const stmt = db.prepare(sql);
      const row = stmt.get(...params) as T | undefined;
      return row ? { ...row } : null;
    },
    async getAllAsync<T>(
      sql: string,
      params: readonly SQLiteBindPrimitive[] = []
    ): Promise<T[]> {
      const stmt = db.prepare(sql);
      return (stmt.all(...params) as T[]).map((row) => ({ ...row }));
    },
    async withTransactionAsync<T>(task: () => Promise<T>): Promise<T> {
      db.exec('BEGIN IMMEDIATE;');
      try {
        const value = await task();
        db.exec('COMMIT;');
        return value;
      } catch (error) {
        db.exec('ROLLBACK;');
        throw error;
      }
    },
    async closeAsync(): Promise<void> {
      db.close();
    },
  };
}
