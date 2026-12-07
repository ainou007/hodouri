import type {
  AcademicYearStatus,
  CreateParentInput,
  CreateStudentInput,
  DatabaseAdapter,
  LinkStudentParentInput,
  Parent,
  ParentListItem,
  SQLiteBindPrimitive,
  Student,
  StudentListFilter,
  StudentListItem,
  StudentParent,
  UpdateParentInput,
  UpdateStudentInput,
  UpdateStudentParentLinkInput,
} from '../types';
import { normalizePhoneNumber, nowIsoString } from '../utils/phone';

function normalizeOptionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function createStudentParentRepository(db: DatabaseAdapter) {
  return {
    async createStudent(input: CreateStudentInput): Promise<Student> {
      const firstName = input.first_name.trim();
      const lastName = input.last_name.trim();
      if (!firstName || !lastName) {
        throw new Error('Le nom et le prénom de l’élève sont obligatoires.');
      }

      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const result = await db.runAsync(
          `INSERT INTO students
            (student_code, first_name, last_name, date_of_birth, gender, photo_uri, notes, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            normalizeOptionalText(input.student_code),
            firstName,
            lastName,
            normalizeOptionalText(input.date_of_birth),
            input.gender ?? null,
            normalizeOptionalText(input.photo_uri),
            normalizeOptionalText(input.notes),
            input.is_active === false ? 0 : 1,
            now,
            now,
          ]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'CREATE',
            'students',
            String(result.lastInsertRowId),
            `Élève créé (${lastName} ${firstName})`,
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
      });
    },

    async createStudentWithEnrollment(
      studentInput: CreateStudentInput,
      enrollmentInput?: {
        academic_year_id: number;
        class_id: number;
        enrolled_at: string;
      } | null
    ): Promise<Student> {
      const firstName = studentInput.first_name.trim();
      const lastName = studentInput.last_name.trim();
      if (!firstName || !lastName) {
        throw new Error('Le nom et le prénom de l’élève sont obligatoires.');
      }

      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const result = await db.runAsync(
          `INSERT INTO students
            (student_code, first_name, last_name, date_of_birth, gender, photo_uri, notes, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            normalizeOptionalText(studentInput.student_code),
            firstName,
            lastName,
            normalizeOptionalText(studentInput.date_of_birth),
            studentInput.gender ?? null,
            normalizeOptionalText(studentInput.photo_uri),
            normalizeOptionalText(studentInput.notes),
            studentInput.is_active === false ? 0 : 1,
            now,
            now,
          ]
        );

        const studentId = result.lastInsertRowId;

        if (enrollmentInput) {
          const year = await db.getFirstAsync<{ id: number; status: AcademicYearStatus }>(
            'SELECT id, status FROM academic_years WHERE id = ?;',
            [enrollmentInput.academic_year_id]
          );
          if (!year) {
            throw new Error('Année scolaire introuvable.');
          }
          if (year.status === 'archived') {
            throw new Error('Impossible d’inscrire un élève dans une année scolaire archivée.');
          }

          await db.runAsync(
            `INSERT INTO enrollments
              (student_id, class_id, academic_year_id, enrolled_at, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, 'active', ?, ?);`,
            [
              studentId,
              enrollmentInput.class_id,
              enrollmentInput.academic_year_id,
              enrollmentInput.enrolled_at,
              now,
              now,
            ]
          );
        }

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'CREATE',
            'students',
            String(studentId),
            `Élève créé (${lastName} ${firstName})`,
            now,
          ]
        );

        const created = await db.getFirstAsync<Student>(
          'SELECT * FROM students WHERE id = ?;',
          [studentId]
        );
        if (!created) {
          throw new Error('Failed to load student after insert.');
        }
        return created;
      });
    },

    async getStudentById(id: number): Promise<Student | null> {
      return db.getFirstAsync<Student>('SELECT * FROM students WHERE id = ?;', [id]);
    },

    async updateStudent(studentId: number, input: UpdateStudentInput): Promise<Student> {
      const firstName = input.first_name.trim();
      const lastName = input.last_name.trim();
      if (!firstName || !lastName) {
        throw new Error('Le nom et le prénom de l’élève sont obligatoires.');
      }

      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const existing = await db.getFirstAsync<Student>(
          'SELECT * FROM students WHERE id = ?;',
          [studentId]
        );
        if (!existing) {
          throw new Error(`Élève ${studentId} introuvable.`);
        }

        const nextIsActive =
          input.is_active === undefined ? existing.is_active : input.is_active ? 1 : 0;

        await db.runAsync(
          `UPDATE students
           SET student_code = ?, first_name = ?, last_name = ?, date_of_birth = ?, gender = ?, photo_uri = ?, notes = ?, is_active = ?, updated_at = ?
           WHERE id = ?;`,
          [
            normalizeOptionalText(input.student_code),
            firstName,
            lastName,
            normalizeOptionalText(input.date_of_birth),
            input.gender ?? null,
            normalizeOptionalText(input.photo_uri),
            normalizeOptionalText(input.notes),
            nextIsActive,
            now,
            studentId,
          ]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'UPDATE',
            'students',
            String(studentId),
            `Élève mis à jour (${lastName} ${firstName})`,
            now,
          ]
        );

        const updated = await this.getStudentById(studentId);
        if (!updated) {
          throw new Error('Failed to load student after update.');
        }
        return updated;
      });
    },

    async setStudentActiveStatus(studentId: number, isActive: boolean): Promise<Student> {
      const now = nowIsoString();
      return db.withTransactionAsync(async () => {
        const existing = await this.getStudentById(studentId);
        if (!existing) {
          throw new Error(`Élève ${studentId} introuvable.`);
        }

        await db.runAsync(
          'UPDATE students SET is_active = ?, updated_at = ? WHERE id = ?;',
          [isActive ? 1 : 0, now, studentId]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            isActive ? 'REACTIVATE' : 'ARCHIVE',
            'students',
            String(studentId),
            `${isActive ? 'Élève réactivé' : 'Élève archivé'} (${existing.last_name} ${existing.first_name})`,
            now,
          ]
        );

        const updated = await this.getStudentById(studentId);
        if (!updated) {
          throw new Error('Failed to load student after status update.');
        }
        return updated;
      });
    },

    async deleteStudentIfUnused(studentId: number): Promise<void> {
      const now = nowIsoString();
      await db.withTransactionAsync(async () => {
        const existing = await this.getStudentById(studentId);
        if (!existing) {
          throw new Error(`Élève ${studentId} introuvable.`);
        }

        const counts = await db.getFirstAsync<{
          enrollments_count: number;
          messages_count: number;
        }>(
          `SELECT
             (SELECT COUNT(*) FROM enrollments WHERE student_id = ?) AS enrollments_count,
             (SELECT COUNT(*) FROM message_logs WHERE student_id = ?) AS messages_count;`,
          [studentId, studentId]
        );

        if ((counts?.enrollments_count ?? 0) > 0 || (counts?.messages_count ?? 0) > 0) {
          throw new Error(
            'Impossible de supprimer un élève ayant un historique d’inscriptions, d’absences ou de messages. Archivez sa fiche à la place.'
          );
        }

        await db.runAsync('DELETE FROM students WHERE id = ?;', [studentId]);
        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'DELETE',
            'students',
            String(studentId),
            `Élève supprimé (${existing.last_name} ${existing.first_name})`,
            now,
          ]
        );
      });
    },

    async listStudents(filter: StudentListFilter = {}): Promise<StudentListItem[]> {
      const params: SQLiteBindPrimitive[] = [];
      const whereClauses: string[] = [];

      if (filter.academicYearId) {
        params.push(filter.academicYearId);
      }

      if (!filter.includeArchived) {
        whereClauses.push('s.is_active = 1');
      }

      const trimmedSearch = filter.search?.trim();
      if (trimmedSearch) {
        const pattern = `%${trimmedSearch.toLowerCase()}%`;
        whereClauses.push(
          `(lower(s.first_name) LIKE ? OR lower(s.last_name) LIKE ? OR lower(s.last_name || ' ' || s.first_name) LIKE ? OR lower(s.first_name || ' ' || s.last_name) LIKE ? OR lower(COALESCE(s.student_code, '')) LIKE ?)`
        );
        params.push(pattern, pattern, pattern, pattern, pattern);
      }

      if (filter.academicYearId) {
        whereClauses.push('e.academic_year_id = ?');
        params.push(filter.academicYearId);
      }

      if (filter.levelId) {
        whereClauses.push('c.level_id = ?');
        params.push(filter.levelId);
      }

      if (filter.classId) {
        whereClauses.push('e.class_id = ?');
        params.push(filter.classId);
      }

      const whereSql =
        whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      return db.getAllAsync<StudentListItem>(
        `SELECT
           s.*,
           e.id AS enrollment_id,
           e.status AS enrollment_status,
           c.id AS class_id,
           c.name AS class_name,
           l.name AS level_name,
           ay.id AS academic_year_id,
           ay.name AS academic_year_name,
           (SELECT COUNT(*) FROM enrollments e_all WHERE e_all.student_id = s.id) AS enrollments_count,
           (SELECT COUNT(*) FROM student_parents sp WHERE sp.student_id = s.id) AS parents_count
         FROM students s
         LEFT JOIN enrollments e ON e.id = (
           SELECT e2.id
           FROM enrollments e2
           INNER JOIN academic_years ay2 ON ay2.id = e2.academic_year_id
           WHERE e2.student_id = s.id
             AND ${filter.academicYearId ? 'e2.academic_year_id = ?' : 'ay2.is_current = 1'}
           ORDER BY CASE WHEN e2.status = 'active' THEN 0 ELSE 1 END, e2.enrolled_at DESC, e2.id DESC
           LIMIT 1
         )
         LEFT JOIN classes c ON c.id = e.class_id
         LEFT JOIN levels l ON l.id = c.level_id
         LEFT JOIN academic_years ay ON ay.id = e.academic_year_id
         ${whereSql}
         ORDER BY s.last_name ASC, s.first_name ASC;`,
        params
      );
    },

    async createParent(input: CreateParentInput): Promise<Parent> {
      const firstName = normalizeOptionalText(input.first_name);
      const lastName = normalizeOptionalText(input.last_name);
      const computedFullName =
        normalizeOptionalText(input.full_name) ??
        [lastName, firstName].filter(Boolean).join(' ').trim();

      if (!computedFullName) {
        throw new Error('Le nom du parent est obligatoire.');
      }

      const now = nowIsoString();
      const phoneNormalized = normalizePhoneNumber(input.phone);

      return db.withTransactionAsync(async () => {
        const duplicate = await db.getFirstAsync<Parent>(
          'SELECT * FROM parents WHERE phone_normalized = ?;',
          [phoneNormalized]
        );
        if (duplicate) {
          throw new Error(
            `Ce numéro de téléphone est déjà enregistré pour ${duplicate.full_name}.`
          );
        }

        const result = await db.runAsync(
          `INSERT INTO parents
            (full_name, first_name, last_name, phone_raw, phone_normalized, email, address, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            computedFullName,
            firstName,
            lastName,
            input.phone.trim(),
            phoneNormalized,
            normalizeOptionalText(input.email),
            normalizeOptionalText(input.address),
            normalizeOptionalText(input.notes),
            now,
            now,
          ]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'CREATE',
            'parents',
            String(result.lastInsertRowId),
            `Parent créé (${computedFullName})`,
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
      });
    },

    async getParentById(parentId: number): Promise<Parent | null> {
      return db.getFirstAsync<Parent>('SELECT * FROM parents WHERE id = ?;', [parentId]);
    },

    async findParentByPhone(phone: string): Promise<Parent | null> {
      const normalized = normalizePhoneNumber(phone);
      return db.getFirstAsync<Parent>(
        'SELECT * FROM parents WHERE phone_normalized = ?;',
        [normalized]
      );
    },

    async updateParent(parentId: number, input: UpdateParentInput): Promise<Parent> {
      const firstName = normalizeOptionalText(input.first_name);
      const lastName = normalizeOptionalText(input.last_name);
      const computedFullName =
        normalizeOptionalText(input.full_name) ??
        [lastName, firstName].filter(Boolean).join(' ').trim();

      if (!computedFullName) {
        throw new Error('Le nom du parent est obligatoire.');
      }

      const now = nowIsoString();
      const phoneNormalized = normalizePhoneNumber(input.phone);

      return db.withTransactionAsync(async () => {
        const existing = await this.getParentById(parentId);
        if (!existing) {
          throw new Error(`Parent ${parentId} introuvable.`);
        }

        const duplicate = await db.getFirstAsync<Parent>(
          'SELECT * FROM parents WHERE phone_normalized = ? AND id != ?;',
          [phoneNormalized, parentId]
        );
        if (duplicate) {
          throw new Error(
            `Ce numéro de téléphone est déjà utilisé par ${duplicate.full_name}.`
          );
        }

        await db.runAsync(
          `UPDATE parents
           SET full_name = ?, first_name = ?, last_name = ?, phone_raw = ?, phone_normalized = ?, email = ?, address = ?, notes = ?, updated_at = ?
           WHERE id = ?;`,
          [
            computedFullName,
            firstName,
            lastName,
            input.phone.trim(),
            phoneNormalized,
            normalizeOptionalText(input.email),
            normalizeOptionalText(input.address),
            normalizeOptionalText(input.notes),
            now,
            parentId,
          ]
        );

        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'UPDATE',
            'parents',
            String(parentId),
            `Parent mis à jour (${computedFullName})`,
            now,
          ]
        );

        const updated = await this.getParentById(parentId);
        if (!updated) {
          throw new Error('Failed to load parent after update.');
        }
        return updated;
      });
    },

    async listParents(search?: string): Promise<ParentListItem[]> {
      const trimmed = search?.trim();
      const params: SQLiteBindPrimitive[] = [];
      let whereSql = '';

      if (trimmed) {
        const pattern = `%${trimmed.toLowerCase()}%`;
        const digits = trimmed.replace(/\D/g, '');
        const phonePattern = digits ? `%${digits}%` : pattern;
        whereSql = `WHERE (
          lower(p.full_name) LIKE ?
          OR lower(COALESCE(p.first_name, '')) LIKE ?
          OR lower(COALESCE(p.last_name, '')) LIKE ?
          OR lower(p.phone_raw) LIKE ?
          OR p.phone_normalized LIKE ?
        )`;
        params.push(pattern, pattern, pattern, pattern, phonePattern);
      }

      return db.getAllAsync<ParentListItem>(
        `SELECT
           p.*,
           (SELECT COUNT(*) FROM student_parents sp WHERE sp.parent_id = p.id) AS students_count,
           (SELECT COUNT(*) FROM justifications j WHERE j.parent_id = p.id) AS justifications_count,
           (SELECT COUNT(*) FROM message_logs m WHERE m.parent_id = p.id) AS messages_count,
           (SELECT group_concat(s.last_name || ' ' || s.first_name, ', ')
            FROM student_parents sp2
            INNER JOIN students s ON s.id = sp2.student_id
            WHERE sp2.parent_id = p.id) AS student_names
         FROM parents p
         ${whereSql}
         ORDER BY p.full_name ASC;`,
        params
      );
    },

    async deleteParentIfUnused(parentId: number): Promise<void> {
      const now = nowIsoString();
      await db.withTransactionAsync(async () => {
        const existing = await this.getParentById(parentId);
        if (!existing) {
          throw new Error(`Parent ${parentId} introuvable.`);
        }

        const counts = await db.getFirstAsync<{
          students_count: number;
          justifications_count: number;
          messages_count: number;
        }>(
          `SELECT
             (SELECT COUNT(*) FROM student_parents WHERE parent_id = ?) AS students_count,
             (SELECT COUNT(*) FROM justifications WHERE parent_id = ?) AS justifications_count,
             (SELECT COUNT(*) FROM message_logs WHERE parent_id = ?) AS messages_count;`,
          [parentId, parentId, parentId]
        );

        if ((counts?.students_count ?? 0) > 0) {
          throw new Error(
            'Impossible de supprimer un parent encore associé à un ou plusieurs élèves. Dissociez d’abord les élèves.'
          );
        }
        if ((counts?.justifications_count ?? 0) > 0 || (counts?.messages_count ?? 0) > 0) {
          throw new Error(
            'Impossible de supprimer un parent lié à des justificatifs ou à l’historique des messages.'
          );
        }

        await db.runAsync('DELETE FROM parents WHERE id = ?;', [parentId]);
        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          ['DELETE', 'parents', String(parentId), `Parent supprimé (${existing.full_name})`, now]
        );
      });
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

    async updateStudentParentLink(
      studentId: number,
      parentId: number,
      input: UpdateStudentParentLinkInput
    ): Promise<StudentParent> {
      const now = nowIsoString();
      const isPrimary = input.is_primary_contact ? 1 : 0;
      const receivesNotifications = input.receives_notifications ? 1 : 0;

      return db.withTransactionAsync(async () => {
        if (isPrimary === 1) {
          await db.runAsync(
            'UPDATE student_parents SET is_primary_contact = 0, updated_at = ? WHERE student_id = ? AND parent_id != ? AND is_primary_contact = 1;',
            [now, studentId, parentId]
          );
        }

        await db.runAsync(
          `UPDATE student_parents
           SET relationship = ?, is_primary_contact = ?, receives_notifications = ?, updated_at = ?
           WHERE student_id = ? AND parent_id = ?;`,
          [input.relationship, isPrimary, receivesNotifications, now, studentId, parentId]
        );

        const updated = await db.getFirstAsync<StudentParent>(
          'SELECT * FROM student_parents WHERE student_id = ? AND parent_id = ?;',
          [studentId, parentId]
        );
        if (!updated) {
          throw new Error('Association parent-élève introuvable.');
        }
        return updated;
      });
    },

    async unlinkStudentParent(studentId: number, parentId: number): Promise<void> {
      const now = nowIsoString();
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          'DELETE FROM student_parents WHERE student_id = ? AND parent_id = ?;',
          [studentId, parentId]
        );
        await db.runAsync(
          `INSERT INTO audit_logs (action, entity_type, entity_id, summary, created_at)
           VALUES (?, ?, ?, ?, ?);`,
          [
            'UNLINK',
            'student_parents',
            `${studentId}:${parentId}`,
            `Association supprimée (élève #${studentId}, parent #${parentId})`,
            now,
          ]
        );
      });
    },

    async listParentsForStudent(
      studentId: number
    ): Promise<
      (Parent &
        Pick<
          StudentParent,
          'relationship' | 'is_primary_contact' | 'receives_notifications'
        >)[]
    > {
      return db.getAllAsync(
        `SELECT p.*, sp.relationship, sp.is_primary_contact, sp.receives_notifications
         FROM parents p
         INNER JOIN student_parents sp ON sp.parent_id = p.id
         WHERE sp.student_id = ?
         ORDER BY sp.is_primary_contact DESC, p.full_name ASC;`,
        [studentId]
      );
    },

    async listStudentsForParent(
      parentId: number
    ): Promise<
      (Student & Pick<StudentParent, 'relationship' | 'is_primary_contact'>)[]
    > {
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
