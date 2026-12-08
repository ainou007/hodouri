import type { AcademicYear, AppActivation, SchoolProfile } from '@/database';

export type ColorScheme = 'light' | 'dark';

export type StakeholderRole = 'absence_manager' | 'app_administrator' | 'parent';

export type OperatorModuleId =
  | 'attendance'
  | 'students'
  | 'parents'
  | 'classes'
  | 'academic_years'
  | 'justifications'
  | 'reports'
  | 'backups';

export interface OperatorModuleItem {
  readonly id: OperatorModuleId;
  readonly title: string;
  readonly description: string;
  readonly statusLabel: string;
}

export interface WorkspaceContextState {
  readonly status: 'loading' | 'ready' | 'error';
  readonly schoolProfile: SchoolProfile | null;
  readonly currentYear: AcademicYear | null;
  readonly activation: AppActivation | null;
  readonly errorMessage: string | null;
  readonly refresh: () => Promise<void>;
}
