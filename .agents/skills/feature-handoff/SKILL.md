---
name: feature-handoff
description: >-
  Use this skill at the end of every development session to review session
  changes, update docs/handoff.md, and produce a practical manual testing
  checklist with steps, expected results, and edge cases.
---

# Feature Handoff

Run this workflow at the end of every development session before delivering the final summary.

## Workflow

### 1. Inspect Session Changes
Run read-only git and workspace checks to see everything changed in the session:
1. Check current branch and working tree: `git status` and `git diff --stat`.
2. Review modified/created files to identify:
   - Implemented features or fixes
   - Architectural or technical decisions
   - Database schema, migration, or seed changes
   - Known limitations, pending tasks, or follow-ups

### 2. Audit Executed Checks
List only commands and checks actually executed after the final edit (e.g., `pnpm exec tsc --noEmit`, `pnpm run lint`, `pnpm dlx expo-doctor`, unit/integration tests).
- Record exact commands and observed outcomes.
- Never claim a test or check passed if it was not run after the final change.
- Clearly separate **Automated Checks Executed** from **Manual Testing Checklist**.

### 3. Build the Manual Testing Checklist
Generate a practical, device/simulator-oriented checklist covering the session's changes:
- **Preconditions**: branch, environment, device/OS, seed/activation state if relevant.
- **Test Cases**: numbered items with:
  - Concrete **Steps**
  - **Expected Result**
  - **Edge Cases** (e.g., empty states, invalid input, offline mode, dark/light theme, safe area, DB constraints, expiration/error paths)

### 4. Update `docs/handoff.md`
Read `docs/handoff.md` if it exists. Preserve relevant prior context (or archive older session entries under a dated/titled history section) while updating the current handoff with:
1. **Session Summary & Branch**
2. **Completed Work**
3. **Files Created or Modified**
4. **Important Implementation Decisions**
5. **Database Changes or Migrations** (or explicitly `None`)
6. **Automated Checks Executed & Results**
7. **Manual Testing Checklist** (steps, expected results, edge cases)
8. **Pending Tasks & Known Issues / Limitations**

### 5. Verify Handoff Quality
- Confirm `docs/handoff.md` is accurate, concise, and reflects actual files and actual command results.
- Ensure no unrelated source files were modified and no git commits/merges were made unless explicitly requested.
