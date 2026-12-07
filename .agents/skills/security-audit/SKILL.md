---
name: security-audit
description: >-
  Use this skill to perform a structured security audit of the React Native +
  Expo school attendance app (SQLite queries, PII handling, Ed25519 activation,
  device binding, local storage/backups, WhatsApp deep links, and dependencies).
---

# Security Audit

Perform a read-only security review of the codebase. **Never silently modify security-sensitive code during an audit**—report findings with severity and request explicit approval before applying significant fixes.

## Audit Scope & Checklist

### 1. Secrets & Key Management
- Scan codebase and config (`app.json`, `eas.json`, `.env*`, `src/`) for hardcoded private keys, tokens, or secrets.
- Verify Ed25519 **private** signing keys are never embedded in the app or committed to Git; only the **public** verification key may be present.

### 2. Device-Bound Activation (`LIFETIME` / `THREE_MONTHS`)
- Inspect Ed25519 signature verification: reject invalid signatures, malformed payloads, expired codes, and codes bound to another device.
- Verify `THREE_MONTHS` expiration calculation uses calendar months from first successful activation and does not delete school data on expiration.
- Check clock-tampering mitigations (best-effort) and ensure no bypasses exist in UI or storage.

### 3. SQLite, Data Integrity & PII Protection
- Verify `PRAGMA foreign_keys = ON` is enforced on every SQLite connection.
- Check all queries use parameterized bindings—flag any string concatenation/interpolation in SQL.
- Verify transactions wrap multi-step writes and migrations are versioned safely.
- Check that student/parent PII (names, phone numbers, justification attachments) is not logged to console, leaked in error messages, or exposed via world-readable paths.

### 4. Local Storage, Backups, File Access & Permissions
- Inspect backup/export and restore flows for path traversal, unvalidated imports, schema/FK corruption, and insecure file sharing permissions.
- Review `app.json` permissions and Expo modules for least-privilege access.

### 5. WhatsApp Deep Links & External URLs
- Inspect `Linking.openURL` / WhatsApp Click-to-Chat URL construction: ensure phone numbers and prefilled text are sanitized and URI-encoded (`encodeURIComponent`), with safe fallback if WhatsApp is unavailable.

### 6. Dependencies & Configuration
- Review `package.json`, `pnpm-lock.yaml`, and `app.json` for vulnerable, unpinned, or non-stable packages, insecure network/cleartext settings, or debug flags left enabled.

## Output Format

Report findings grouped by severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `INFO`). For each finding include:
- **Severity** & **Title**
- **Affected Files** (with line numbers)
- **Explanation & Impact**
- **Recommended Remediation**

Conclude with **Audit Coverage & Limitations** (what was inspected, what could not be verified statically, and explicit statement that absence of obvious issues does not guarantee security). Ask for approval before modifying security-sensitive code.
