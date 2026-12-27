# Supabase production patches

These SQL files document patches already applied to the existing Elunea Supabase project.

The database currently has historical migrations that are not present in this repository. Therefore this folder is intentionally **not** the Supabase CLI migration directory. Do not copy these files into `supabase/migrations` or run them against a blank project until the complete baseline migration history has been restored and reconciled.

The SQL is retained here for review, traceability, and controlled recovery of the existing production database.

## 2026-12-27 — legacy quota RPC permissions

The old V9/V10 quota routines and `consume_aelys_ai_usage` no longer have
EXECUTE permission for `PUBLIC`, `anon`, or `authenticated`. They remain
defined for controlled rollback and are owner-executable only. Current V13
quota reservation remains callable by `service_role` and the database owner.

Verification confirmed the authenticated role cannot execute any of these
five routines, while the V13 reserve routine remains service-role-only.
