export interface LevelFormValues {
  name: string;
  code: string;
  sortOrder: string;
}

export interface LevelValidationErrors {
  name?: string;
  sortOrder?: string;
}

export interface ClassFormValues {
  academicYearId: number | null;
  levelId: number | null;
  name: string;
  section: string;
  capacity: string;
}

export interface ClassValidationErrors {
  academicYearId?: string;
  levelId?: string;
  name?: string;
  capacity?: string;
}

export function validateLevelForm(values: LevelFormValues): LevelValidationErrors {
  const errors: LevelValidationErrors = {};
  if (!values.name.trim()) {
    errors.name = 'Le nom du niveau est obligatoire.';
  }

  const trimmedOrder = values.sortOrder.trim();
  if (trimmedOrder) {
    const parsed = Number(trimmedOrder);
    if (!Number.isInteger(parsed) || parsed < 0) {
      errors.sortOrder = 'L’ordre doit être un entier positif ou nul.';
    }
  }

  return errors;
}

export function validateClassForm(values: ClassFormValues): ClassValidationErrors {
  const errors: ClassValidationErrors = {};

  if (!values.academicYearId) {
    errors.academicYearId = 'Veuillez sélectionner une année scolaire.';
  }
  if (!values.levelId) {
    errors.levelId = 'Veuillez associer la classe à un niveau scolaire.';
  }
  if (!values.name.trim()) {
    errors.name = 'Le nom de la classe est obligatoire.';
  }

  const trimmedCapacity = values.capacity.trim();
  if (trimmedCapacity) {
    const parsed = Number(trimmedCapacity);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      errors.capacity = 'La capacité doit être un entier strictement positif.';
    }
  }

  return errors;
}
