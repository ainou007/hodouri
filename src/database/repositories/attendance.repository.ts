import type {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  CreateAttendanceRecordInput,
  CreateAttendanceSessionInput,
  CreateAttendanceStatusInput,
  CreateJustificationInput,
  DatabaseAdapter,
  Justification,
  JustificationReviewStatus,
} from '../types';
import { nowIsoString } from '../utils/phone';

export function createAttendanceRepository(db: DatabaseAdapter) {
  return {
    async listStatuses(): Promise<AttendanceStatus[]> {
      return db.getAllAsync<AttendanceStatus>(
        'SELECT * FROM attendance_statuses WHERE is_active = 1 ORDER BY sort_order ASC, id ASC;'
      );
    },

    async createStatus(input: CreateAttendanceStatusInput): Promise<AttendanceStatus> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO attendance_statuses
          (code, label, color_token, counts_as_absent, is_system, is_active, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?);`,
        [
          input.code.trim().toLowerCase(),
          input.label.trim(),
          input.color_token.trim(),
          input.counts_as_absent ? 1 : 0,
          input.is_active === false ? 0 : 1,
          input.sort_order ?? 100,
          now,
          now,
        ]
      );
      const created = await db.getFirstAsync<AttendanceStatus>(
        'SELECT * FROM attendance_statuses WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load attendance status after insert.');
      }
      return created;
    },

    async createSession(input: CreateAttendanceSessionInput): Promise<AttendanceSession> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO attendance_sessions
          (class_id, session_date, mode, period_key, label, starts_at, ends_at, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          input.class_id,
          input.session_date,
          input.mode,
          input.period_key ?? 'default',
          input.label ?? null,
          input.starts_at ?? null,
          input.ends_at ?? null,
          input.notes ?? null,
          now,
          now,
        ]
      );
      const created = await db.getFirstAsync<AttendanceSession>(
        'SELECT * FROM attendance_sessions WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load attendance session after insert.');
      }
      return created;
    },

    async listSessionsByClassAndDate(
      classId: number,
      sessionDate: string
    ): Promise<AttendanceSession[]> {
      return db.getAllAsync<AttendanceSession>(
        'SELECT * FROM attendance_sessions WHERE class_id = ? AND session_date = ? ORDER BY id ASC;',
        [classId, sessionDate]
      );
    },

    async createRecord(input: CreateAttendanceRecordInput): Promise<AttendanceRecord> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO attendance_records
          (attendance_session_id, enrollment_id, status_id, arrival_time, departure_time, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          input.attendance_session_id,
          input.enrollment_id,
          input.status_id,
          input.arrival_time ?? null,
          input.departure_time ?? null,
          input.notes ?? null,
          now,
          now,
        ]
      );
      const created = await db.getFirstAsync<AttendanceRecord>(
        'SELECT * FROM attendance_records WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load attendance record after insert.');
      }
      return created;
    },

    async listRecordsBySession(sessionId: number): Promise<AttendanceRecord[]> {
      return db.getAllAsync<AttendanceRecord>(
        'SELECT * FROM attendance_records WHERE attendance_session_id = ? ORDER BY id ASC;',
        [sessionId]
      );
    },

    async createJustification(input: CreateJustificationInput): Promise<Justification> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO justifications
          (attendance_record_id, parent_id, reason, document_uri, review_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'pending', ?, ?);`,
        [
          input.attendance_record_id,
          input.parent_id ?? null,
          input.reason.trim(),
          input.document_uri ?? null,
          now,
          now,
        ]
      );
      const created = await db.getFirstAsync<Justification>(
        'SELECT * FROM justifications WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load justification after insert.');
      }
      return created;
    },

    async reviewJustification(
      justificationId: number,
      reviewStatus: Exclude<JustificationReviewStatus, 'pending'>,
      reviewNotes?: string | null
    ): Promise<Justification> {
      const now = nowIsoString();
      await db.runAsync(
        `UPDATE justifications
         SET review_status = ?, review_notes = ?, reviewed_at = ?, updated_at = ?
         WHERE id = ?;`,
        [reviewStatus, reviewNotes ?? null, now, now, justificationId]
      );
      const updated = await db.getFirstAsync<Justification>(
        'SELECT * FROM justifications WHERE id = ?;',
        [justificationId]
      );
      if (!updated) {
        throw new Error(`Justification ${justificationId} not found.`);
      }
      return updated;
    },
  };
}
