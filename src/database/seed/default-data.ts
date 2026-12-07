import type { DatabaseAdapter } from '../types';
import { nowIsoString } from '../utils/phone';

interface DefaultAttendanceStatusSeed {
  readonly code: string;
  readonly label: string;
  readonly colorToken: string;
  readonly countsAsAbsent: number;
  readonly sortOrder: number;
}

const DEFAULT_ATTENDANCE_STATUSES: readonly DefaultAttendanceStatusSeed[] = [
  { code: 'present', label: 'Present', colorToken: 'success', countsAsAbsent: 0, sortOrder: 1 },
  { code: 'absent', label: 'Absent', colorToken: 'destructive', countsAsAbsent: 1, sortOrder: 2 },
  { code: 'late', label: 'Late', colorToken: 'warning', countsAsAbsent: 0, sortOrder: 3 },
  { code: 'excused', label: 'Excused', colorToken: 'muted', countsAsAbsent: 0, sortOrder: 4 },
];

/**
 * Idempotently seeds required default reference data without overwriting user edits.
 */
export async function seedDefaultData(db: DatabaseAdapter): Promise<void> {
  const now = nowIsoString();

  await db.withTransactionAsync(async () => {
    for (const status of DEFAULT_ATTENDANCE_STATUSES) {
      await db.runAsync(
        `INSERT OR IGNORE INTO attendance_statuses
          (code, label, color_token, counts_as_absent, is_system, is_active, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, 1, 1, ?, ?, ?);`,
        [
          status.code,
          status.label,
          status.colorToken,
          status.countsAsAbsent,
          status.sortOrder,
          now,
          now,
        ]
      );
    }
  });
}
