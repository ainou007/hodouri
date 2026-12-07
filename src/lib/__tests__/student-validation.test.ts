import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validateStudentForm } from '../validation/student';

describe('student form validation', () => {
  it('requires firstName, lastName, valid past DOB, and safe photo URI', () => {
    const errors = validateStudentForm(
      {
        lastName: ' ',
        firstName: '',
        studentCode: '',
        dateOfBirth: '2099-01-01',
        gender: null,
        photoUri: 'javascript:alert(1)',
        notes: '',
        isActive: true,
        initialAcademicYearId: 1,
        initialClassId: 2,
        enrolledAt: '2026-02-30',
      },
      false
    );

    assert.ok(errors.lastName);
    assert.ok(errors.firstName);
    assert.ok(errors.dateOfBirth);
    assert.ok(errors.photoUri);
    assert.ok(errors.enrolledAt);
  });

  it('accepts valid student form values', () => {
    const errors = validateStudentForm(
      {
        lastName: 'Bennani',
        firstName: 'Amina',
        studentCode: 'ELV-001',
        dateOfBirth: '2014-05-12',
        gender: 'female',
        photoUri: 'file:///local/photo.jpg',
        notes: 'RAS',
        isActive: true,
        initialAcademicYearId: 1,
        initialClassId: 2,
        enrolledAt: '2026-09-01',
      },
      false
    );

    assert.deepEqual(errors, {});
  });
});
