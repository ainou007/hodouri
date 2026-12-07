import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validateParentForm } from '../validation/parent';

describe('parent form validation', () => {
  it('requires lastName, firstName, valid phone, and valid optional email', () => {
    const errors = validateParentForm({
      lastName: ' ',
      firstName: '',
      phone: '123',
      email: 'bad-email',
      address: '',
      notes: '',
    });

    assert.ok(errors.lastName);
    assert.ok(errors.firstName);
    assert.ok(errors.phone);
    assert.ok(errors.email);
  });

  it('accepts valid parent form values', () => {
    const errors = validateParentForm({
      lastName: 'Kabbaj',
      firstName: 'Rachid',
      phone: '+212 6 11 22 33 44',
      email: 'rachid@kabbaj.ma',
      address: '10 Rue Atlas',
      notes: '',
    });

    assert.deepEqual(errors, {});
  });
});
