# AGENT.md

## 1. Project Overview & Tech Stack
- Mobile school attendance app using **React Native**, **Expo**, and **TypeScript** (`pnpm` exclusively).
- **One installation = one school = one independent local SQLite database** (Expo SQLite).
- **Offline-first**: no backend, multi-tenancy, authentication, or cloud sync unless explicitly requested.
- Single operator (school absence manager); no teacher or parent accounts.
- **UI**: [React Native Reusables](https://reactnativereusables.com/) + existing NativeWind/theme setup. Prefer RNR primitives before custom UI.

## 2. Architecture & Domain Rules
- Modular feature-based structure separating UI, business logic, database access, types, and utilities.
- Inspect existing structure and dependencies before creating, moving, or adding packages.
- **School & Academics**: manage school profile, academic years, levels, and classes (scoped to an academic year). Preserve historical academic years, enrollments, and attendance records.
- **Students & Parents**: many-to-many student-parent links (father, mother, or both; parent with multiple children). Parent phone numbers must be unique within the school database.
- **Attendance**: support flexible workflows (daily, sessions, morning/afternoon, entry/exit), statuses (present, absent, late, excused, configurable), justifications/attachments, history, dashboard, statistics, and reports.
- **WhatsApp**: use Click-to-Chat with a prefilled message; operator sends manually. Never mark messages as sent/delivered automatically.

## 3. Database, Privacy & Security
- SQLite is the single source of truth; **never** create `schools` tables or `school_id` columns.
- Enable `PRAGMA foreign_keys = ON` on every connection; use foreign keys, unique/CHECK constraints, and indexes.
- Use parameterized queries only (never concatenate user input into SQL) and transactions for related writes.
- Implement versioned migrations; never delete historical records across academic years.
- Support backup/restore while preserving relational integrity and protecting student/parent PII (never log PII or expose backups insecurely).
- Run `security-audit` when touching SQLite, activation, backups, deep links, or sensitive data; never silently modify security-sensitive code during an audit.

## 4. Device-Bound Activation
- Support `LIFETIME` and `THREE_MONTHS` (three calendar months from first successful activation), bound to one device.
- Verify **Ed25519** signatures using an embedded public key; **never** embed or commit the private signing key.
- Reject invalid signatures, expired codes, and codes for other devices.
- On expiration, block normal usage and show a contact-owner screen with a WhatsApp action; **never** delete school data.
- Offline clock-tampering protection is best-effort; never claim perfect protection.

## 5. UI / UX & Scope Discipline
- Keep a consistent design system (tokens, spacing, typography, variants); build mobile-first, accessible, responsive screens with loading, empty, success, and error states, plus confirmation for destructive actions.
- Do not invent screens, workflows, trial durations, or pricing outside approved requirements.

## 6. Git Branch Workflow & Session Handoff (Mandatory)
- **Git**: Inspect branch and status first. **NEVER** work directly on `main`; create/use a `feat/*` branch. Never discard, overwrite, or commit user changes, and do not commit or merge unless explicitly requested.
- **Development**: Validate inputs and DB errors, run TypeScript (`pnpm exec tsc --noEmit`), lint (`pnpm run lint`), and tests after changes, and fix regressions.
- **Session End**: Always invoke the `feature-handoff` skill at the end of every development session to update `docs/handoff.md` and generate a manual testing checklist.
