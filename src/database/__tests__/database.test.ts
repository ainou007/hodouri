import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { DEFAULT_MIGRATIONS, runMigrations } from '../migrations/runner';
import type { Migration } from '../migrations/types';
import { createAcademicYearRepository } from '../repositories/academic-year.repository';
import { createAttendanceRepository } from '../repositories/attendance.repository';
import { createClassRepository } from '../repositories/class.repository';
import { createMessageLogRepository } from '../repositories/communication-and-system.repository';
import { createEnrollmentRepository } from '../repositories/enrollment.repository';
import { createSchoolProfileRepository } from '../repositories/school-profile.repository';
import { createStudentParentRepository } from '../repositories/student-parent.repository';
import { seedDefaultData } from '../seed/default-data';
import type { DatabaseAdapter } from '../types';
import { createNodeSQLiteAdapter } from './node-sqlite-adapter';

const EXPECTED_TABLES = [
  'academic_years',
  'app_activation',
  'app_settings',
  'attendance_records',
  'attendance_sessions',
  'attendance_statuses',
  'audit_logs',
  'classes',
  'enrollments',
  'justifications',
  'levels',
  'message_logs',
  'parents',
  'schema_versions',
  'school_profile',
  'student_parents',
  'students',
];

async function setupTestDb(): Promise<DatabaseAdapter> {
  const db = createNodeSQLiteAdapter();
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await runMigrations(db);
  await seedDefaultData(db);
  return db;
}

describe('SQLite database foundation', () => {
  const openDbs: DatabaseAdapter[] = [];

  afterEach(async () => {
    while (openDbs.length > 0) {
      const db = openDbs.pop();
      if (db) {
        await db.closeAsync();
      }
    }
  });

  it('initializes all expected tables without schools or school_id', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC;"
    );
    assert.deepEqual(
      tables.map((t) => t.name),
      EXPECTED_TABLES
    );

    for (const table of EXPECTED_TABLES) {
      const columns = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table});`);
      assert.equal(
        columns.some((c) => c.name === 'school_id'),
        false,
        `Table ${table} must not contain school_id`
      );
    }
  });

  it('tracks schema_versions and runs incremental migrations while preserving data', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const versionsInitial = await db.getAllAsync<{ version: number; name: string }>(
      'SELECT version, name FROM schema_versions ORDER BY version ASC;'
    );
    assert.deepEqual(versionsInitial, [
      { version: 1, name: '001_initial_schema' },
      { version: 2, name: '002_school_profile_logo_and_info' },
      { version: 3, name: '003_enforce_class_level_and_uniqueness' },
      { version: 4, name: '004_student_photo' },
      { version: 5, name: '005_parent_name_and_address' },
    ]);

    const years = createAcademicYearRepository(db);
    await years.create({
      name: '2026-2027',
      start_date: '2026-09-01',
      end_date: '2027-06-30',
      is_current: true,
    });

    const v6Migration: Migration = {
      version: 6,
      name: '006_add_test_note_column',
      async up(txDb) {
        await txDb.execAsync('ALTER TABLE levels ADD COLUMN description TEXT;');
      },
    };

    const versionsV6 = await runMigrations(db, [...DEFAULT_MIGRATIONS, v6Migration]);
    assert.equal(versionsV6.length, 6);
    assert.equal(versionsV6[5]?.version, 6);

    const preservedYear = await years.getCurrent();
    assert.equal(preservedYear?.name, '2026-2027');
  });

  it('upserts and reads school_profile including logo_uri, additional_info, and audit log', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const repo = createSchoolProfileRepository(db);
    assert.equal(await repo.get(), null);

    await assert.rejects(
      () => repo.upsert({ name: '   ' }),
      /nom de l’établissement est obligatoire/
    );

    const saved = await repo.upsert({
      name: 'Lycée Ibn Sina',
      code: 'ETB-01',
      director_name: 'M. El Fassi',
      address: '12 Avenue Mohammed V',
      phone: '+212 5 22 00 00 00',
      email: 'contact@ibnsina.ma',
      logo_uri: 'file:///local/logo.png',
      additional_info: 'Horaires : 08h30 - 17h00',
    });

    assert.equal(saved.id, 1);
    assert.equal(saved.name, 'Lycée Ibn Sina');
    assert.equal(saved.logo_uri, 'file:///local/logo.png');
    assert.equal(saved.additional_info, 'Horaires : 08h30 - 17h00');

    const updated = await repo.upsert({
      name: 'Lycée Ibn Sina — Annexe',
      logo_uri: null,
      additional_info: null,
    });
    assert.equal(updated.id, 1);
    assert.equal(updated.name, 'Lycée Ibn Sina — Annexe');
    assert.equal(updated.logo_uri, null);

    const audits = await db.getAllAsync<{ action: string; entity_type: string }>(
      "SELECT action, entity_type FROM audit_logs WHERE entity_type = 'school_profile';"
    );
    assert.equal(audits.length, 2);
  });

  it('enforces foreign keys including composite class-year enrollment integrity', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const years = createAcademicYearRepository(db);
    const classes = createClassRepository(db);
    const students = createStudentParentRepository(db);
    const enrollments = createEnrollmentRepository(db);

    const y1 = await years.create({
      name: '2025-2026',
      start_date: '2025-09-01',
      end_date: '2026-06-30',
    });
    const y2 = await years.create({
      name: '2026-2027',
      start_date: '2026-09-01',
      end_date: '2027-06-30',
      is_current: true,
    });
    const level = await classes.createLevel({ name: 'Primaire', code: 'PRI', sort_order: 1 });
    const c1 = await classes.createClass({
      academic_year_id: y1.id,
      level_id: level.id,
      name: 'Grade 1A',
    });
    const s1 = await students.createStudent({ first_name: 'Amina', last_name: 'Bennani' });

    await assert.rejects(
      () =>
        enrollments.create({
          student_id: s1.id,
          class_id: c1.id,
          academic_year_id: y2.id,
          enrolled_at: '2026-09-02',
        }),
      /FOREIGN KEY constraint failed/
    );
  });

  it('enforces unique normalized parent phone numbers', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const repo = createStudentParentRepository(db);
    const p1 = await repo.createParent({
      full_name: 'Karim Tazi',
      phone: '+212 6 12-34-56-78',
    });
    assert.equal(p1.phone_normalized, '+212612345678');

    await assert.rejects(
      () =>
        repo.createParent({
          full_name: 'Karim Duplicate',
          phone: '00212 (612) 345 678',
        }),
      /déjà enregistré/
    );

    await assert.rejects(
      () =>
        db.runAsync(
          `INSERT INTO parents (full_name, phone_raw, phone_normalized, created_at, updated_at)
           VALUES ('Raw Dup', '00212612345678', '+212612345678', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');`
        ),
      /UNIQUE constraint failed/
    );
  });

  it('enforces at most one current academic year at a time', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const years = createAcademicYearRepository(db);
    const y1 = await years.create({
      name: '2025-2026',
      start_date: '2025-09-01',
      end_date: '2026-06-30',
      is_current: true,
    });
    const y2 = await years.create({
      name: '2026-2027',
      start_date: '2026-09-01',
      end_date: '2027-06-30',
    });

    await assert.rejects(
      () =>
        db.runAsync(
          'UPDATE academic_years SET is_current = 1 WHERE id = ?;',
          [y2.id]
        ),
      /UNIQUE constraint failed/
    );

    const switched = await years.setCurrent(y2.id);
    assert.equal(switched.id, y2.id);
    assert.equal(switched.is_current, 1);

    const all = await years.listAll();
    const y1After = all.find((y) => y.id === y1.id);
    assert.equal(y1After?.is_current, 0);
  });

  it('prevents duplicate student-parent links and enforces at most one primary contact', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const repo = createStudentParentRepository(db);
    const student = await repo.createStudent({ first_name: 'Youssef', last_name: 'Alaoui' });
    const father = await repo.createParent({ full_name: 'Hassan Alaoui', phone: '+212600000001' });
    const mother = await repo.createParent({ full_name: 'Salma Alaoui', phone: '+212600000002' });

    await repo.linkStudentParent({
      student_id: student.id,
      parent_id: father.id,
      relationship: 'father',
      is_primary_contact: true,
    });

    await assert.rejects(
      () =>
        repo.linkStudentParent({
          student_id: student.id,
          parent_id: father.id,
          relationship: 'father',
        }),
      /UNIQUE constraint failed/
    );

    await assert.rejects(
      () =>
        db.runAsync(
          `INSERT INTO student_parents (student_id, parent_id, relationship, is_primary_contact, receives_notifications, created_at, updated_at)
           VALUES (?, ?, 'mother', 1, 1, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');`,
          [student.id, mother.id]
        ),
      /UNIQUE constraint failed/
    );

    await repo.linkStudentParent({
      student_id: student.id,
      parent_id: mother.id,
      relationship: 'mother',
      is_primary_contact: true,
    });

    const parents = await repo.listParentsForStudent(student.id);
    const primaryCount = parents.filter((p) => p.is_primary_contact === 1).length;
    assert.equal(primaryCount, 1);
    assert.equal(parents[0]?.id, mother.id);
  });

  it('preserves historical enrollments across academic years', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const years = createAcademicYearRepository(db);
    const classes = createClassRepository(db);
    const students = createStudentParentRepository(db);
    const enrollments = createEnrollmentRepository(db);

    const y1 = await years.create({
      name: '2025-2026',
      start_date: '2025-09-01',
      end_date: '2026-06-30',
      is_current: true,
    });
    const y2 = await years.create({
      name: '2026-2027',
      start_date: '2026-09-01',
      end_date: '2027-06-30',
    });
    const level = await classes.createLevel({ name: 'Primaire', sort_order: 1 });
    const c1 = await classes.createClass({
      academic_year_id: y1.id,
      level_id: level.id,
      name: 'Grade 1',
    });
    const c2 = await classes.createClass({
      academic_year_id: y2.id,
      level_id: level.id,
      name: 'Grade 2',
    });
    const s1 = await students.createStudent({ first_name: 'Nora', last_name: 'Idrissi' });

    await enrollments.create({
      student_id: s1.id,
      class_id: c1.id,
      academic_year_id: y1.id,
      enrolled_at: '2025-09-01',
      status: 'completed',
    });
    await years.setCurrent(y2.id);
    await years.archive(y1.id);
    await enrollments.create({
      student_id: s1.id,
      class_id: c2.id,
      academic_year_id: y2.id,
      enrolled_at: '2026-09-01',
      status: 'active',
    });

    const history = await enrollments.listByStudent(s1.id);
    assert.equal(history.length, 2);
  });

  it('manages academic year update, archive, safe delete, and preserves historical attendance on switch', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const years = createAcademicYearRepository(db);
    const classes = createClassRepository(db);
    const students = createStudentParentRepository(db);
    const enrollments = createEnrollmentRepository(db);
    const attendance = createAttendanceRepository(db);

    const y1 = await years.create({
      name: '2025-2026',
      start_date: '2025-09-01',
      end_date: '2026-06-30',
      is_current: true,
    });

    // No classes or enrollments are auto-created
    assert.equal((await classes.listByAcademicYear(y1.id)).length, 0);

    const level = await classes.createLevel({ name: 'Primaire', sort_order: 1 });
    const c1 = await classes.createClass({
      academic_year_id: y1.id,
      level_id: level.id,
      name: 'Grade 1A',
    });
    const s1 = await students.createStudent({ first_name: 'Lina', last_name: 'Amrani' });
    const e1 = await enrollments.create({
      student_id: s1.id,
      class_id: c1.id,
      academic_year_id: y1.id,
      enrolled_at: '2025-09-02',
    });
    const sess1 = await attendance.createSession({
      class_id: c1.id,
      session_date: '2025-10-01',
      mode: 'daily',
    });
    const present = (await attendance.listStatuses()).find((s) => s.code === 'present');
    assert.ok(present);
    if (!present) {
      throw new Error('Expected present status');
    }
    await attendance.createRecord({
      attendance_session_id: sess1.id,
      enrollment_id: e1.id,
      status_id: present.id,
    });

    const y2 = await years.create({
      name: '2026-2027',
      start_date: '2026-09-01',
      end_date: '2027-06-30',
    });

    // Cannot archive current year or delete year with history
    await assert.rejects(() => years.archive(y1.id), /courante/);
    await assert.rejects(() => years.deleteIfEmpty(y1.id), /courante/);

    // Switch current year to y2; y1 historical counts and records remain intact
    await years.setCurrent(y2.id);
    await years.archive(y1.id);

    const summaries = await years.listAllWithCounts();
    const y1Summary = summaries.find((y) => y.id === y1.id);
    assert.equal(y1Summary?.status, 'archived');
    assert.equal(y1Summary?.is_current, 0);
    assert.equal(y1Summary?.classes_count, 1);
    assert.equal(y1Summary?.enrollments_count, 1);
    assert.equal(y1Summary?.attendance_records_count, 1);

    await assert.rejects(() => years.deleteIfEmpty(y1.id), /historiques/);

    // Empty planned year can be updated and deleted safely
    const y3 = await years.create({
      name: '2027-2028',
      start_date: '2027-09-01',
      end_date: '2028-06-30',
    });
    const updatedY3 = await years.update(y3.id, {
      name: '2027-2028',
      start_date: '2027-09-05',
      end_date: '2028-07-05',
      status: 'planned',
    });
    assert.equal(updatedY3.start_date, '2027-09-05');

    await years.deleteIfEmpty(y3.id);
    assert.equal(await years.getById(y3.id), null);
  });

  it('supports levels & classes CRUD, filtering, uniqueness, and historical preservation', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const years = createAcademicYearRepository(db);
    const classes = createClassRepository(db);
    const students = createStudentParentRepository(db);
    const enrollments = createEnrollmentRepository(db);

    const y1 = await years.create({
      name: '2025-2026',
      start_date: '2025-09-01',
      end_date: '2026-06-30',
      is_current: true,
    });
    const y2 = await years.create({
      name: '2026-2027',
      start_date: '2026-09-01',
      end_date: '2027-06-30',
    });

    const l1 = await classes.createLevel({ name: 'Primaire', code: 'PRI', sort_order: 1 });
    const l2 = await classes.createLevel({ name: 'Collège', code: 'COL', sort_order: 2 });
    const lUnused = await classes.createLevel({ name: 'Lycée', code: 'LYC', sort_order: 3 });

    const c1 = await classes.createClass({
      academic_year_id: y1.id,
      level_id: l1.id,
      name: 'Groupe A',
      section: 'Matin',
      capacity: 30,
    });

    // Same name in different level (same year) is allowed
    const c2 = await classes.createClass({
      academic_year_id: y1.id,
      level_id: l2.id,
      name: 'Groupe A',
    });

    // Duplicate name in same (academic_year_id, level_id) is rejected
    await assert.rejects(
      () =>
        classes.createClass({
          academic_year_id: y1.id,
          level_id: l1.id,
          name: 'Groupe A',
        }),
      /UNIQUE constraint failed/
    );

    // Filter by level
    const filtered = await classes.listSummariesByAcademicYear(y1.id, l1.id);
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0]?.id, c1.id);

    // Level in use cannot be deleted; unused level can be deleted
    await assert.rejects(() => classes.deleteLevelIfUnused(l1.id), /associé/);
    await classes.deleteLevelIfUnused(lUnused.id);

    // Enroll a student in c1, then rename c1 and verify enrollment link remains intact
    const student = await students.createStudent({ first_name: 'Sami', last_name: 'Berrada' });
    await enrollments.create({
      student_id: student.id,
      class_id: c1.id,
      academic_year_id: y1.id,
      enrolled_at: '2025-09-02',
    });

    const renamed = await classes.updateClass(c1.id, {
      level_id: l1.id,
      name: 'Groupe A1',
      section: 'Matin',
      capacity: 32,
    });
    assert.equal(renamed.name, 'Groupe A1');
    assert.equal((await enrollments.listByClass(c1.id)).length, 1);

    // Class with enrollment cannot be deleted; empty class c2 can be deleted
    await assert.rejects(() => classes.deleteClassIfEmpty(c1.id), /inscriptions/);
    await classes.deleteClassIfEmpty(c2.id);

    // Archive y1 after switching current to y2; archived classes become read-only
    await years.setCurrent(y2.id);
    await years.archive(y1.id);

    await assert.rejects(
      () =>
        classes.updateClass(c1.id, {
          level_id: l1.id,
          name: 'Should Fail',
        }),
      /archivée/
    );
    assert.equal((await classes.listSummariesByAcademicYear(y1.id)).length, 1);
    assert.equal((await classes.listSummariesByAcademicYear(y2.id)).length, 0);
  });

  it('supports student CRUD, search/filters, class transfer, archival, and safe delete', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const years = createAcademicYearRepository(db);
    const classes = createClassRepository(db);
    const studentsRepo = createStudentParentRepository(db);
    const enrollmentsRepo = createEnrollmentRepository(db);
    const attendanceRepo = createAttendanceRepository(db);

    const year = await years.create({
      name: '2026-2027',
      start_date: '2026-09-01',
      end_date: '2027-06-30',
      is_current: true,
    });
    const level = await classes.createLevel({ name: 'Collège', code: 'COL', sort_order: 1 });
    const classA = await classes.createClass({
      academic_year_id: year.id,
      level_id: level.id,
      name: '1AC-A',
    });
    const classB = await classes.createClass({
      academic_year_id: year.id,
      level_id: level.id,
      name: '1AC-B',
    });

    const st = await studentsRepo.createStudentWithEnrollment(
      {
        first_name: 'Kenza',
        last_name: 'Chraibi',
        student_code: 'ELV-101',
        date_of_birth: '2013-04-10',
        gender: 'female',
        photo_uri: 'file:///local/kenza.jpg',
        notes: 'RAS',
      },
      {
        academic_year_id: year.id,
        class_id: classA.id,
        enrolled_at: '2026-09-01',
      }
    );

    assert.equal(st.photo_uri, 'file:///local/kenza.jpg');

    // Record attendance in classA before transfer
    const sess = await attendanceRepo.createSession({
      class_id: classA.id,
      session_date: '2026-09-15',
      mode: 'daily',
    });
    const present = (await attendanceRepo.listStatuses()).find((s) => s.code === 'present');
    assert.ok(present);
    if (!present) {
      throw new Error('Expected present status');
    }
    const initialEnrollments = await enrollmentsRepo.listDetailsByStudent(st.id);
    assert.equal(initialEnrollments.length, 1);
    const enrA = initialEnrollments[0];
    assert.ok(enrA);
    if (!enrA) {
      throw new Error('Expected initial enrollment');
    }

    await attendanceRepo.createRecord({
      attendance_session_id: sess.id,
      enrollment_id: enrA.id,
      status_id: present.id,
    });

    // Update student identity without altering enrollment history
    const updated = await studentsRepo.updateStudent(st.id, {
      first_name: 'Kenza',
      last_name: 'Chraibi-Alami',
      student_code: 'ELV-101',
      photo_uri: 'file:///local/kenza-v2.jpg',
    });
    assert.equal(updated.last_name, 'Chraibi-Alami');

    // Transfer student to classB; old enrollment stays transferred with attendance intact
    await enrollmentsRepo.transferStudent({
      student_id: st.id,
      from_enrollment_id: enrA.id,
      to_class_id: classB.id,
      academic_year_id: year.id,
      transferred_at: '2026-10-01',
    });

    const history = await enrollmentsRepo.listDetailsByStudent(st.id);
    assert.equal(history.length, 2);
    const activeEnr = history.find((e) => e.status === 'active');
    const transferredEnr = history.find((e) => e.status === 'transferred');
    assert.equal(activeEnr?.class_id, classB.id);
    assert.equal(transferredEnr?.class_id, classA.id);
    assert.equal(transferredEnr?.left_at, '2026-10-01');
    assert.equal(transferredEnr?.attendance_records_count, 1);

    // Search & filter
    const foundByCode = await studentsRepo.listStudents({ search: 'ELV-101' });
    assert.equal(foundByCode.length, 1);
    assert.equal(foundByCode[0]?.class_id, classB.id);

    const foundInClassA = await studentsRepo.listStudents({
      academicYearId: year.id,
      classId: classA.id,
    });
    assert.equal(foundInClassA.length, 0);

    // Archive hides student by default; includeArchived reveals
    await studentsRepo.setStudentActiveStatus(st.id, false);
    assert.equal((await studentsRepo.listStudents()).length, 0);
    assert.equal((await studentsRepo.listStudents({ includeArchived: true })).length, 1);

    // Cannot delete student with enrollment history; unused student can be deleted
    await assert.rejects(() => studentsRepo.deleteStudentIfUnused(st.id), /historique/);
    const unused = await studentsRepo.createStudent({ first_name: 'Temp', last_name: 'Test' });
    await studentsRepo.deleteStudentIfUnused(unused.id);
    assert.equal(await studentsRepo.getStudentById(unused.id), null);
  });

  it('supports parent CRUD, phone uniqueness on update, M:N siblings, unlink, and safe delete', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const repo = createStudentParentRepository(db);
    const s1 = await repo.createStudent({ first_name: 'Yassine', last_name: 'Kabbaj' });
    const s2 = await repo.createStudent({ first_name: 'Salma', last_name: 'Kabbaj' });

    const p1 = await repo.createParent({
      first_name: 'Rachid',
      last_name: 'Kabbaj',
      phone: '+212 6 11-22-33-44',
      email: 'rachid@kabbaj.ma',
      address: '10 Rue Atlas',
    });
    const p2 = await repo.createParent({
      first_name: 'Latifa',
      last_name: 'Kabbaj',
      phone: '0655667788',
    });

    // Duplicate phone on create or update is rejected
    await assert.rejects(
      () =>
        repo.createParent({
          first_name: 'Dup',
          last_name: 'Test',
          phone: '00212 611223344',
        }),
      /déjà enregistré/
    );
    await assert.rejects(
      () =>
        repo.updateParent(p2.id, {
          first_name: 'Latifa',
          last_name: 'Kabbaj',
          phone: '+212611223344',
        }),
      /déjà utilisé/
    );

    // Sibling association: p1 linked to both s1 and s2
    await repo.linkStudentParent({
      student_id: s1.id,
      parent_id: p1.id,
      relationship: 'father',
      is_primary_contact: true,
    });
    await repo.linkStudentParent({
      student_id: s2.id,
      parent_id: p1.id,
      relationship: 'father',
      is_primary_contact: false,
    });
    await repo.linkStudentParent({
      student_id: s1.id,
      parent_id: p2.id,
      relationship: 'mother',
      is_primary_contact: false,
    });

    // Update p1 coordinates without losing student links
    const updatedP1 = await repo.updateParent(p1.id, {
      first_name: 'Rachid',
      last_name: 'Kabbaj',
      phone: '+212 6 11 22 33 99',
      address: '20 Rue Atlas',
    });
    assert.equal(updatedP1.phone_normalized, '+212611223399');
    assert.equal((await repo.listStudentsForParent(p1.id)).length, 2);

    // Search by normalized phone digits
    const byPhone = await repo.listParents('611223399');
    assert.equal(byPhone.length, 1);
    assert.equal(byPhone[0]?.students_count, 2);

    // Switch primary contact via updateStudentParentLink
    await repo.updateStudentParentLink(s1.id, p2.id, {
      relationship: 'mother',
      is_primary_contact: true,
      receives_notifications: true,
    });
    const s1Parents = await repo.listParentsForStudent(s1.id);
    assert.equal(s1Parents.filter((p) => p.is_primary_contact === 1).length, 1);
    assert.equal(s1Parents.find((p) => p.id === p2.id)?.is_primary_contact, 1);

    // Cannot delete parent while linked; unlinking removes only the link
    await assert.rejects(() => repo.deleteParentIfUnused(p2.id), /associé/);
    await repo.unlinkStudentParent(s1.id, p2.id);
    assert.ok(await repo.getStudentById(s1.id));
    await repo.deleteParentIfUnused(p2.id);
    assert.equal(await repo.getParentById(p2.id), null);
  });

  it('supports multiple attendance modes and prevents duplicate attendance records', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const years = createAcademicYearRepository(db);
    const classes = createClassRepository(db);
    const students = createStudentParentRepository(db);
    const enrollments = createEnrollmentRepository(db);
    const attendance = createAttendanceRepository(db);

    const year = await years.create({
      name: '2026-2027',
      start_date: '2026-09-01',
      end_date: '2027-06-30',
      is_current: true,
    });
    const level = await classes.createLevel({ name: 'Primaire', sort_order: 1 });
    const cls = await classes.createClass({
      academic_year_id: year.id,
      level_id: level.id,
      name: 'Grade 3A',
    });
    const student = await students.createStudent({ first_name: 'Omar', last_name: 'Fassi' });
    const enrollment = await enrollments.create({
      student_id: student.id,
      class_id: cls.id,
      academic_year_id: year.id,
      enrolled_at: '2026-09-01',
    });

    const morning = await attendance.createSession({
      class_id: cls.id,
      session_date: '2026-10-15',
      mode: 'half_day',
      period_key: 'morning',
      label: 'Morning',
    });
    const afternoon = await attendance.createSession({
      class_id: cls.id,
      session_date: '2026-10-15',
      mode: 'half_day',
      period_key: 'afternoon',
      label: 'Afternoon',
    });
    const entryExit = await attendance.createSession({
      class_id: cls.id,
      session_date: '2026-10-15',
      mode: 'entry_exit',
      period_key: 'gate',
    });

    const sessions = await attendance.listSessionsByClassAndDate(cls.id, '2026-10-15');
    assert.equal(sessions.length, 3);
    assert.ok(morning.id !== afternoon.id && afternoon.id !== entryExit.id);

    const statuses = await attendance.listStatuses();
    const present = statuses.find((s) => s.code === 'present');
    assert.ok(present);
    if (!present) {
      throw new Error('Expected seeded present status');
    }

    await attendance.createRecord({
      attendance_session_id: morning.id,
      enrollment_id: enrollment.id,
      status_id: present.id,
      arrival_time: '08:05',
    });

    await assert.rejects(
      () =>
        attendance.createRecord({
          attendance_session_id: morning.id,
          enrollment_id: enrollment.id,
          status_id: present.id,
        }),
      /UNIQUE constraint failed/
    );
  });

  it('seeds default statuses idempotently without overwriting customizations', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const attendance = createAttendanceRepository(db);
    await db.runAsync(
      "UPDATE attendance_statuses SET label = 'On Time' WHERE code = 'present';"
    );

    await seedDefaultData(db);
    const statuses = await attendance.listStatuses();
    assert.equal(statuses.length, 4);
    assert.equal(statuses.find((s) => s.code === 'present')?.label, 'On Time');
  });

  it('uses parameterized queries and rejects invalid message_logs statuses', async () => {
    const db = await setupTestDb();
    openDbs.push(db);

    const students = createStudentParentRepository(db);
    const messages = createMessageLogRepository(db);

    const injectedName = "Ali'); DROP TABLE students; --";
    const student = await students.createStudent({
      first_name: injectedName,
      last_name: 'Safe',
    });
    const fetched = await students.getStudentById(student.id);
    assert.equal(fetched?.first_name, injectedName);

    const prepared = await messages.createPrepared({
      student_id: student.id,
      phone_normalized: '+212600000099',
      message_body: 'Absence notice',
    });
    assert.equal(prepared.status, 'prepared');

    const opened = await messages.markOpened(prepared.id);
    assert.equal(opened.status, 'opened');
    assert.ok(opened.opened_at);

    await assert.rejects(
      () =>
        db.runAsync(
          "INSERT INTO message_logs (phone_normalized, message_body, status, prepared_at) VALUES ('+212600000099', 'test', 'delivered', '2026-01-01T00:00:00.000Z');"
        ),
      /CHECK constraint failed/
    );
  });
});
