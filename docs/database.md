# SQLite Database Documentation

## Overview
- **Engine:** Expo SQLite (`expo-sqlite@~58.0.18`), offline-first, single local database (`hodouri.db`).
- **Scope:** One installation = one school. There is **no** `schools` table and **no** `school_id` column anywhere in the schema.
- **Foreign Keys:** `PRAGMA foreign_keys = ON` is enforced on initialization and before migrations.

## Schema & Relationships (v1)

| Table | Purpose & Key Constraints |
|---|---|
| `schema_versions` | Tracks applied migrations (`version` PK, `name`, `applied_at`). |
| `school_profile` | Single-row (`id = 1` CHECK) local school metadata (`name`, `code`, `director_name`, `address`, `phone`, `email`, `logo_uri`, `additional_info`). |
| `academic_years` | Academic years (`start_date < end_date`, `status` in `planned`/`active`/`archived`). Partial unique index `idx_academic_years_single_current` enforces at most one `is_current = 1`. |
| `levels` | Educational stages/levels (`name` UNIQUE, optional `code` UNIQUE). |
| `classes` | Year-scoped classes (`academic_year_id` FK `ON DELETE RESTRICT`, `level_id` NOT NULL FK `ON DELETE RESTRICT` via migration `003`, `UNIQUE(academic_year_id, level_id, name)`, `UNIQUE(id, academic_year_id)`). |
| `students` | Student profiles (`student_code` UNIQUE, `photo_uri` via migration `004`, `is_active` 0/1). |
| `parents` | Parent/guardian profiles (`phone_normalized` UNIQUE, `first_name`, `last_name`, `address` via migration `005`). |
| `student_parents` | M:N student–parent links (`relationship` in `father`/`mother`/`guardian`, `UNIQUE(student_id, parent_id)`). Partial unique index `idx_student_parents_single_primary` enforces at most one `is_primary_contact = 1` per student. |
| `enrollments` | Historical-preserving student enrollments (`FOREIGN KEY (class_id, academic_year_id) REFERENCES classes(id, academic_year_id) ON DELETE RESTRICT`, `UNIQUE(student_id, class_id, academic_year_id)`). |
| `attendance_statuses` | Configurable statuses; seeded idempotently with `present`, `absent`, `late`, `excused`. |
| `attendance_sessions` | Flexible sessions per class/date (`mode` in `daily`/`half_day`/`session`/`entry_exit`, `UNIQUE(class_id, session_date, mode, period_key)`). |
| `attendance_records` | Per-enrollment attendance (`UNIQUE(attendance_session_id, enrollment_id)`), arrival/departure times, notes, timestamps. |
| `justifications` | Absence justifications linked to `attendance_records` (`ON DELETE RESTRICT`) and optional `parents` (`ON DELETE SET NULL`). |
| `message_logs` | WhatsApp Click-to-Chat history (`status` restricted to `prepared` or `opened`; never `sent`/`delivered`). |
| `app_settings` | Local key-value settings. |
| `audit_logs` | Local traceability log for important actions. |
| `app_activation` | Single-row (`id = 1` CHECK) persistence for `LIFETIME` or `THREE_MONTHS` device-bound activation. Verification logic lives outside the DB layer. |

## Initialization & Usage
```ts
import { getDatabase, createAcademicYearRepository } from '@/database';

const db = await getDatabase();
const academicYears = createAcademicYearRepository(db);
const current = await academicYears.getCurrent();
```
`getDatabase()` (via `initializeDatabase()`) opens `hodouri.db`, enables `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`, runs pending migrations, and idempotently seeds default `attendance_statuses`.

## Migration Strategy & Adding Migrations
1. Create `src/database/migrations/002_<descriptive_name>.ts` implementing `Migration` (`version: 2`, `name`, `up(db)`).
2. Append it to `DEFAULT_MIGRATIONS` in `src/database/migrations/runner.ts`.
3. Each migration runs inside `withTransactionAsync` and is recorded in `schema_versions`. Never drop or truncate user tables in migrations; use additive `ALTER TABLE` or table-rebuild-and-copy patterns to preserve user data.

## Running Database Tests
```bash
pnpm verify
```
`pnpm run test` compiles the database modules with `tsconfig.test.json` and runs `node --test` against an in-memory `node:sqlite` (`DatabaseSync`) adapter (`src/database/__tests__/node-sqlite-adapter.ts`).

## Limitations & Unresolved Decisions
- `node:sqlite` tests validate real SQLite 3.x constraints and repository SQL, but on-device `expo-sqlite` runtime behavior must still be tested on iOS/Android simulators/devices.
- Ed25519 signature verification, device-ID binding, WhatsApp URL building, and backup/restore export/import flows are not yet implemented.
