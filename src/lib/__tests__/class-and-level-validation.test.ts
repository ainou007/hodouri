import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validateClassForm, validateLevelForm } from '../validation/class-and-level';

describe('class and level form validation', () => {
  it('validates level name and non-negative integer sortOrder', () => {
    const invalid = validateLevelForm({
      name: '  ',
      code: '',
      sortOrder: '-1',
    });
    assert.ok(invalid.name);
    assert.ok(invalid.sortOrder);

    const valid = validateLevelForm({
      name: 'Primaire',
      code: 'PRI',
      sortOrder: '1',
    });
    assert.deepEqual(valid, {});
  });

  it('requires academicYearId, levelId, name, and positive integer capacity', () => {
    const invalid = validateClassForm({
      academicYearId: null,
      levelId: null,
      name: ' ',
      section: '',
      capacity: '0',
    });
    assert.ok(invalid.academicYearId);
    assert.ok(invalid.levelId);
    assert.ok(invalid.name);
    assert.ok(invalid.capacity);

    const valid = validateClassForm({
      academicYearId: 1,
      levelId: 2,
      name: '1ère Année A',
      section: 'Sciences',
      capacity: '30',
    });
    assert.deepEqual(valid, {});
  });
});
