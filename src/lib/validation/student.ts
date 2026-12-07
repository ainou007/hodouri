import type { StudentGender } from '../../database/types';
import { isValidIsoDate } from './academic-year';
import { isSafeLogoUri } from './school-profile';

export interface StudentFormValues {
  lastName: string;
  firstName: string;
  studentCode: string;
  dateOfBirth: string;
  gender: StudentGender | null;
  photoUri: string | null;
  notes: string;
  isActive: boolean;
  initialAcademicYearId: number | null;
  initialClassId: number | null;
  enrolledAt: string;
}

export interface StudentValidationErrors {
  lastName?: string;
  firstName?: string;
  dateOfBirth?: string;
  photoUri?: string;
  enrolledAt?: string;
}

export function validateStudentForm(
  values: StudentFormValues,
  isEditing: boolean
): StudentValidationErrors {
  const errors: StudentValidationErrors = {};

  if (!values.lastName.trim()) {
    errors.lastName = 'Le nom de l’élève est obligatoire.';
  }
  if (!values.firstName.trim()) {
    errors.firstName = 'Le prénom de l’élève est obligatoire.';
  }

  const trimmedDob = values.dateOfBirth.trim();
  if (trimmedDob) {
    if (!isValidIsoDate(trimmedDob)) {
      errors.dateOfBirth = 'Date de naissance invalide (format AAAA-MM-JJ).';
    } else {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (trimmedDob > todayIso) {
        errors.dateOfBirth = 'La date de naissance ne peut pas être dans le futur.';
      }
    }
  }

  if (values.photoUri && !isSafeLogoUri(values.photoUri)) {
    errors.photoUri = 'Le chemin de la photo sélectionnée est invalide.';
  }

  if (!isEditing && values.initialClassId !== null) {
    const trimmedEnrolledAt = values.enrolledAt.trim();
    if (!isValidIsoDate(trimmedEnrolledAt)) {
      errors.enrolledAt = 'Date d’inscription invalide (format AAAA-MM-JJ).';
    }
  }

  return errors;
}
