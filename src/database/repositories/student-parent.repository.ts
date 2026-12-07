import type {
  CreateParentInput,
  CreateStudentInput,
  DatabaseAdapter,
  LinkStudentParentInput,
  Parent,
  Student,
  StudentParent,
} from '../types';
import { normalizePhoneNumber, nowIsoString } from '../utils/phone';

export function createStudentParentRepository(db: DatabaseAdapter) {
  return {
    async createStudent(input: CreateStudentInput): Promise<Student> {
      const now = nowIsoString();
      const result = await db.runAsync(
        `INSERT INTO students
          (student_code, first_name, last_name, date_of_birth, gender, notes, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          input.student_code ?? null,
          input.first_name.trim(),
          input.last_name.trim(),
          input.date_of_birth ?? null,
          input.gender ?? null,
          input.notes ?? null,
          input.is_active === false ? 0 : 1,
          now,
          now,
        ]
      );
      const created = await db.getFirstAsync<Student>(
        'SELECT * FROM students WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load student after insert.');
      }
      return created;
    },

    async getStudentById(id: number): Promise<Student | null> {
      return db.getFirstAsync<Student>('SELECT * FROM students WHERE id = ?;', [id]);
    },

    async createParent(input: CreateParentInput): Promise<Parent> {
      const now = nowIsoString();
      const phoneNormalized = normalizePhoneNumber(input.phone);
      const result = await db.runAsync(
        `INSERT INTO parents
          (full_name, phone_raw, phone_normalized, email, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          input.full_name.trim(),
          input.phone.trim(),
          phoneNormalized,
          input.email ?? null,
          input.notes ?? null,
          now,
          now,
        ]
      );
      const created = await db.getFirstAsync<Parent>(
        'SELECT * FROM parents WHERE id = ?;',
        [result.lastInsertRowId]
      );
      if (!created) {
        throw new Error('Failed to load parent after insert.');
      }
      return created;
    },

    async findParentByPhone(phone: string): Promise<Parent | null> {
      const normalized = normalizePhoneNumber(phone);
      return db.getFirstAsync<Parent>(
        'SELECT * FROM parents WHERE phone_normalized = ?;',
        [normalized]
      );
    },

    async linkStudentParent(input: LinkStudentParentInput): Promise<StudentParent> {
      const now = nowIsoString();
      const isPrimary = input.is_primary_contact ? 1 : 0;
      const receivesNotifications = input.receives_notifications === false ? 0 : 1;

      return db.withTransactionAsync(async () => {
        if (isPrimary === 1) {
          await db.runAsync(
            'UPDATE student_parents SET is_primary_contact = 0, updated_at = ? WHERE student_id = ? AND is_primary_contact = 1;',
            [now, input.student_id]
          );
        }

        const result = await db.runAsync(
          `INSERT INTO student_parents
            (student_id, parent_id, relationship, is_primary_contact, receives_notifications, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?);`,
          [
            input.student_id,
            input.parent_id,
            input.relationship,
            isPrimary,
            receivesNotifications,
            now,
            now,
          ]
        );
        const created = await db.getFirstAsync<StudentParent>(
          'SELECT * FROM student_parents WHERE id = ?;',
          [result.lastInsertRowId]
        );
        if (!created) {
          throw new Error('Failed to load student_parents link after insert.');
        }
        return created;
      });
    },

    async listParentsForStudent(studentId: number): Promise<(Parent & Pick<StudentParent, 'relationship' | 'is_primary_contact' | 'receives_notifications'>)[]> {
      return db.getAllAsync(
        `SELECT p.*, sp.relationship, sp.is_primary_contact, sp.receives_notifications
         FROM parents p
         INNER JOIN student_parents sp ON sp.parent_id = p.id
         WHERE sp.student_id = ?
         ORDER BY sp.is_primary_contact DESC, p.full_name ASC;`,
        [studentId]
      );
    },

    async listStudentsForParent(parentId: number): Promise<(Student & Pick<StudentParent, 'relationship' | 'is_primary_contact'>)[]> {
      return db.getAllAsync(
        `SELECT s.*, sp.relationship, sp.is_primary_contact
         FROM students s
         INNER JOIN student_parents sp ON sp.student_id = s.id
         WHERE sp.parent_id = ?
         ORDER BY s.last_name ASC, s.first_name ASC;`,
        [parentId]
      );
    },
  };
}
