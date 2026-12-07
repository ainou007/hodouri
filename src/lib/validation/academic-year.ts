import type { AcademicYearStatus } from '../../database/types';

export interface AcademicYearFormValues {
  name: string;
  startDate: string;
  endDate: string;
  status: AcademicYearStatus;
  isCurrent: boolean;
}

export interface AcademicYearValidationErrors {
  name?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
}

const ACADEMIC_YEAR_NAME_REGEX = /^(\d{4})-(\d{4})$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value.trim());
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateAcademicYearForm(
  values: AcademicYearFormValues
): AcademicYearValidationErrors {
  const errors: AcademicYearValidationErrors = {};
  const trimmedName = values.name.trim();

  if (!trimmedName) {
    errors.name = 'Le nom de l’année scolaire est obligatoire (ex. 2026-2027).';
  } else {
    const match = ACADEMIC_YEAR_NAME_REGEX.exec(trimmedName);
    if (!match) {
      errors.name = 'Format attendu : AAAA-AAAA (ex. 2026-2027).';
    } else {
      const startYear = Number(match[1]);
      const endYear = Number(match[2]);
      if (endYear !== startYear + 1) {
        errors.name = 'L’année de fin doit suivre l’année de début (ex. 2026-2027).';
      }
    }
  }

  const trimmedStart = values.startDate.trim();
  const trimmedEnd = values.endDate.trim();

  if (!isValidIsoDate(trimmedStart)) {
    errors.startDate = 'Date de début invalide (format AAAA-MM-JJ).';
  }
  if (!isValidIsoDate(trimmedEnd)) {
    errors.endDate = 'Date de fin invalide (format AAAA-MM-JJ).';
  }

  if (!errors.startDate && !errors.endDate && trimmedStart >= trimmedEnd) {
    errors.endDate = 'La date de fin doit être postérieure à la date de début.';
  }

  if (values.isCurrent && values.status === 'archived') {
    errors.status = 'Une année archivée ne peut pas être définie comme courante.';
  }

  return errors;
}
