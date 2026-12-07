import * as SQLite from 'expo-sqlite';

import { runMigrations } from './migrations/runner';
import { seedDefaultData } from './seed/default-data';
import type { DatabaseAdapter, SQLiteBindPrimitive, SQLiteRunResult } from './types';

export const DEFAULT_DATABASE_NAME = 'hodouri.db';

/**
 * Wraps an Expo SQLiteDatabase instance in the shared DatabaseAdapter interface.
 */
export function createExpoSQLiteAdapter(sqliteDb: SQLite.SQLiteDatabase): DatabaseAdapter {
  return {
    async execAsync(sql: string): Promise<void> {
      await sqliteDb.execAsync(sql);
    },
    async runAsync(
      sql: string,
      params: readonly SQLiteBindPrimitive[] = []
    ): Promise<SQLiteRunResult> {
      const result = await sqliteDb.runAsync(sql, [...params]);
      return {
        changes: result.changes,
        lastInsertRowId: result.lastInsertRowId,
      };
    },
    async getFirstAsync<T>(
      sql: string,
      params: readonly SQLiteBindPrimitive[] = []
    ): Promise<T | null> {
      return sqliteDb.getFirstAsync<T>(sql, [...params]);
    },
    async getAllAsync<T>(
      sql: string,
      params: readonly SQLiteBindPrimitive[] = []
    ): Promise<T[]> {
      return sqliteDb.getAllAsync<T>(sql, [...params]);
    },
    async withTransactionAsync<T>(task: () => Promise<T>): Promise<T> {
      let output: T | undefined;
      let hasOutput = false;
      await sqliteDb.withTransactionAsync(async () => {
        output = await task();
        hasOutput = true;
      });
      if (!hasOutput) {
        throw new Error('Transaction completed without returning a value.');
      }
      return output as T;
    },
    async closeAsync(): Promise<void> {
      await sqliteDb.closeAsync();
    },
  };
}

let activeDatabase: DatabaseAdapter | null = null;
let initializingPromise: Promise<DatabaseAdapter> | null = null;

/**
 * Opens (if no adapter is provided), enforces foreign keys, migrates, and seeds the database.
 */
export async function initializeDatabase(
  adapter?: DatabaseAdapter,
  databaseName: string = DEFAULT_DATABASE_NAME
): Promise<DatabaseAdapter> {
  if (adapter) {
    await adapter.execAsync('PRAGMA foreign_keys = ON;');
    await runMigrations(adapter);
    await seedDefaultData(adapter);
    return adapter;
  }

  if (activeDatabase) {
    return activeDatabase;
  }

  if (!initializingPromise) {
    initializingPromise = (async () => {
      const sqliteDb = await SQLite.openDatabaseAsync(databaseName);
      const expoAdapter = createExpoSQLiteAdapter(sqliteDb);
      await expoAdapter.execAsync('PRAGMA foreign_keys = ON;');
      await expoAdapter.execAsync('PRAGMA journal_mode = WAL;');
      await runMigrations(expoAdapter);
      await seedDefaultData(expoAdapter);
      activeDatabase = expoAdapter;
      return expoAdapter;
    })().finally(() => {
      initializingPromise = null;
    });
  }

  return initializingPromise;
}

export async function getDatabase(): Promise<DatabaseAdapter> {
  return initializeDatabase();
}

export async function closeDatabase(): Promise<void> {
  if (!activeDatabase) {
    return;
  }
  const db = activeDatabase;
  activeDatabase = null;
  await db.closeAsync();
}
