import type { UpsertSchoolProfileInput } from '../../database/types';

export interface SchoolProfileFormValues {
  name: string;
  code: string;
  directorName: string;
  address: string;
  phone: string;
  email: string;
  additionalInfo: string;
  logoUri: string | null;
}

export interface SchoolProfileValidationErrors {
  name?: string;
  phone?: string;
  email?: string;
  logoUri?: string;
}

const ALLOWED_LOCAL_IMAGE_PREFIXES = [
  'file://',
  'content://',
  'ph://',
  'assets-library://',
  'data:image/',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isSafeLogoUri(uri: string): boolean {
  const normalized = uri.trim().toLowerCase();
  return ALLOWED_LOCAL_IMAGE_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

export function validateSchoolProfileForm(
  values: SchoolProfileFormValues
): SchoolProfileValidationErrors {
  const errors: SchoolProfileValidationErrors = {};

  if (!values.name.trim()) {
    errors.name = 'Le nom de l’établissement est obligatoire.';
  }

  const trimmedPhone = values.phone.trim();
  if (trimmedPhone) {
    const digits = trimmedPhone.replace(/\D/g, '');
    if (digits.length < 6) {
      errors.phone = 'Le numéro de téléphone doit contenir au moins 6 chiffres.';
    }
  }

  const trimmedEmail = values.email.trim();
  if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'L’adresse e-mail n’est pas valide.';
  }

  if (values.logoUri && !isSafeLogoUri(values.logoUri)) {
    errors.logoUri = 'Le chemin du logo sélectionné est invalide.';
  }

  return errors;
}

export function toUpsertSchoolProfileInput(
  values: SchoolProfileFormValues
): UpsertSchoolProfileInput {
  return {
    name: values.name.trim(),
    code: values.code.trim() || null,
    director_name: values.directorName.trim() || null,
    address: values.address.trim() || null,
    phone: values.phone.trim() || null,
    email: values.email.trim() || null,
    additional_info: values.additionalInfo.trim() || null,
    logo_uri: values.logoUri,
  };
}
