import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isSafeLogoUri,
  toUpsertSchoolProfileInput,
  validateSchoolProfileForm,
} from '../validation/school-profile';

describe('school profile form validation', () => {
  it('requires non-empty school name and validates email, phone, and logo URI', () => {
    const emptyErrors = validateSchoolProfileForm({
      name: '   ',
      code: '',
      directorName: '',
      address: '',
      phone: '123',
      email: 'not-an-email',
      additionalInfo: '',
      logoUri: 'javascript:alert(1)',
    });

    assert.ok(emptyErrors.name);
    assert.ok(emptyErrors.phone);
    assert.ok(emptyErrors.email);
    assert.ok(emptyErrors.logoUri);
  });

  it('accepts valid form values and local image URIs', () => {
    assert.equal(isSafeLogoUri('file:///var/mobile/logo.png'), true);
    assert.equal(isSafeLogoUri('content://media/external/images/1'), true);
    assert.equal(isSafeLogoUri('https://example.com/logo.png'), false);

    const errors = validateSchoolProfileForm({
      name: '  École Al Amal  ',
      code: 'EA-01',
      directorName: 'Mme Nadia',
      address: 'Rue 1',
      phone: '+212 6 11 22 33 44',
      email: 'contact@alamal.ma',
      additionalInfo: 'Ouvert lun-ven',
      logoUri: 'file:///local/logo.png',
    });

    assert.deepEqual(errors, {});

    const payload = toUpsertSchoolProfileInput({
      name: '  École Al Amal  ',
      code: '  ',
      directorName: 'Mme Nadia',
      address: '',
      phone: '+212 6 11 22 33 44',
      email: 'contact@alamal.ma',
      additionalInfo: 'Ouvert lun-ven',
      logoUri: 'file:///local/logo.png',
    });

    assert.equal(payload.name, 'École Al Amal');
    assert.equal(payload.code, null);
    assert.equal(payload.address, null);
    assert.equal(payload.logo_uri, 'file:///local/logo.png');
  });
});
