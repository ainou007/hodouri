import * as React from 'react';

import {
  createAcademicYearRepository,
  createSchoolProfileRepository,
  createSystemRepository,
  getDatabase,
} from '@/database';
import type { WorkspaceContextState } from '@/types';

type WorkspaceSnapshot = Omit<WorkspaceContextState, 'refresh'>;

async function fetchWorkspaceSnapshot(): Promise<WorkspaceSnapshot> {
  try {
    const db = await getDatabase();
    const schoolRepo = createSchoolProfileRepository(db);
    const yearRepo = createAcademicYearRepository(db);
    const systemRepo = createSystemRepository(db);

    const [schoolProfile, currentYear, activation] = await Promise.all([
      schoolRepo.get(),
      yearRepo.getCurrent(),
      systemRepo.getActivation(),
    ]);

    return {
      status: 'ready',
      schoolProfile,
      currentYear,
      activation,
      errorMessage: null,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Erreur lors de l’initialisation de la base SQLite locale.';
    return {
      status: 'error',
      schoolProfile: null,
      currentYear: null,
      activation: null,
      errorMessage: message,
    };
  }
}

export function useWorkspaceDatabase(): WorkspaceContextState {
  const [state, setState] = React.useState<WorkspaceSnapshot>({
    status: 'loading',
    schoolProfile: null,
    currentYear: null,
    activation: null,
    errorMessage: null,
  });

  const refresh = React.useCallback(async () => {
    setState((prev) => ({ ...prev, status: 'loading', errorMessage: null }));
    const next = await fetchWorkspaceSnapshot();
    setState(next);
  }, []);

  React.useEffect(() => {
    let active = true;
    void fetchWorkspaceSnapshot().then((next) => {
      if (active) {
        setState(next);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return {
    ...state,
    refresh,
  };
}
