import type {
  AppActivation,
  AppSetting,
  AuditLog,
  CreateMessageLogInput,
  DatabaseAdapter,
  MessageLog,
  SaveAppActivationInput,
} from '../types';
import { nowIsoString } from '../utils/phone';

export function createMessageLogRepository(db: DatabaseAdapter) {
  return {
    async createPrepared(input: CreateMessageLogInput): Promise<MessageLog> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO message_logs
          (student_id, parent_id, attendance_record_id, phone_normalized, message_body, status, prepared_at)
         VALUES (?, ?, ?, ?, ?, 'prepared', ?);`,
        [
          input.student_id ?? null,
          input.parent_id ?? null,
          input.attendance_record_id ?? null,
          input.phone_normalized,
          input.message_body,
          now,
        ]
      );
      const created = await db.getFirstAsync<MessageLog>(
        'SELECT * FROM message_logs WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load message log after insert.');
      }
      return created;
    },

    async markOpened(messageLogId: number): Promise<MessageLog> {
      const now = nowIsoString();
      await db.runAsync(
        "UPDATE message_logs SET status = 'opened', opened_at = ? WHERE id = ?;",
        [now, messageLogId]
      );
      const updated = await db.getFirstAsync<MessageLog>(
        'SELECT * FROM message_logs WHERE id = ?;',
        [messageLogId]
      );
      if (!updated) {
        throw new Error(`Message log ${messageLogId} not found.`);
      }
      return updated;
    },
  };
}

export function createSystemRepository(db: DatabaseAdapter) {
  return {
    async setSetting(key: string, value: string): Promise<AppSetting> {
      const now = nowIsoString();
      await db.runAsync(
        `INSERT INTO app_settings (key, value, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET
          value = excluded.value,
          updated_at = excluded.updated_at;`,
        [key.trim(), value, now]
      );
      const saved = await db.getFirstAsync<AppSetting>(
        'SELECT * FROM app_settings WHERE key = ?;',
        [key.trim()]
      );
      if (!saved) {
        throw new Error('Failed to load app setting after upsert.');
      }
      return saved;
    },

    async getSetting(key: string): Promise<AppSetting | null> {
      return db.getFirstAsync<AppSetting>(
        'SELECT * FROM app_settings WHERE key = ?;',
        [key]
      );
    },

    async appendAuditLog(
      action: string,
      entityType: string,
      entityId: string | null,
      summary: string
    ): Promise<AuditLog> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
         VALUES (?, ?, ?, ?, ?);`,
        [action, entityType, entityId, summary, now]
      );
      const created = await db.getFirstAsync<AuditLog>(
        'SELECT * FROM audit_logs WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load audit log after insert.');
      }
      return created;
    },

    async getActivation(): Promise<AppActivation | null> {
      return db.getFirstAsync<AppActivation>(
        'SELECT * FROM app_activation WHERE id = 1;'
      );
    },

    /**
     * Persists a pre-verified activation payload.
     * Ed25519 signature verification must be performed outside the persistence layer.
     */
    async saveActivation(input: SaveAppActivationInput): Promise<AppActivation> {
      const now = nowIsoString();
      await db.runAsync(
        `INSERT INTO app_activation
          (id, activation_type, device_id, activation_code, signature, activated_at, expires_at, last_verified_at, created_at, updated_at)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
          activation_type = excluded.activation_type,
          device_id = excluded.device_id,
          activation_code = excluded.activation_code,
          signature = excluded.signature,
          activated_at = excluded.activated_at,
          expires_at = excluded.expires_at,
          last_verified_at = excluded.last_verified_at,
          updated_at = excluded.updated_at;`,
        [
          input.activation_type,
          input.device_id,
          input.activation_code,
          input.signature,
          input.activated_at,
          input.expires_at ?? null,
          input.last_verified_at,
          now,
          now,
        ]
      );
      const saved = await this.getActivation();
      if (!saved) {
        throw new Error('Failed to load app_activation after upsert.');
      }
      return saved;
    },
  };
}
