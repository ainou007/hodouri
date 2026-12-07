import { normalizePhoneNumber } from '../../database/utils/phone';

export interface ParentFormValues {
  lastName: string;
  firstName: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}

export interface ParentValidationErrors {
  lastName?: string;
  firstName?: string;
  phone?: string;
  email?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateParentForm(values: ParentFormValues): ParentValidationErrors {
  const errors: ParentValidationErrors = {};

  if (!values.lastName.trim()) {
    errors.lastName = 'Le nom du parent est obligatoire.';
  }
  if (!values.firstName.trim()) {
    errors.firstName = 'Le prénom du parent est obligatoire.';
  }

  try {
    normalizePhoneNumber(values.phone);
  } catch (error) {
    errors.phone =
      error instanceof Error
        ? error.message
        : 'Numéro de téléphone invalide.';
  }

  const trimmedEmail = values.email.trim();
  if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'L’adresse e-mail n’est pas valide.';
  }

  return errors;
}
