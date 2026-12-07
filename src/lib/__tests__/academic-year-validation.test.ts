import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isValidIsoDate, validateAcademicYearForm } from '../validation/academic-year';

describe('academic year form validation', () => {
  it('validates ISO calendar dates accurately', () => {
    assert.equal(isValidIsoDate('2026-09-01'), true);
    assert.equal(isValidIsoDate('2026-02-30'), false);
    assert.equal(isValidIsoDate('01-09-2026'), false);
  });

  it('rejects malformed names, non-consecutive years, inverted dates, and archived current year', () => {
    const errors = validateAcademicYearForm({
      name: '2026-2028',
      startDate: '2027-06-30',
      endDate: '2026-09-01',
      status: 'archived',
      isCurrent: true,
    });

    assert.ok(errors.name);
    assert.ok(errors.endDate);
    assert.ok(errors.status);
  });

  it('accepts valid academic year values', () => {
    const errors = validateAcademicYearForm({
      name: '2026-2027',
      startDate: '2026-09-01',
      endDate: '2027-06-30',
      status: 'active',
      isCurrent: true,
    });

    assert.deepEqual(errors, {});
  });
});
