import type { DatabaseAdapter } from '../types';

export interface Migration {
  readonly version: number;
  readonly name: string;
  up(db: DatabaseAdapter): Promise<void>;
}
