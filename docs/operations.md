# Operations Runbook

## Health
GET /api/health should return ok true. Alert on non-200 for 5 minutes.

## Backups
Back up DB_PATH daily. Test restore monthly. For Postgres, enable automated backups and point-in-time recovery.

## Incidents
- App down: check platform logs, health endpoint, recent deploy, roll back.
- Provider failures: set PROVIDER_MODE=mock to keep dashboard usable, label data illustrative, investigate keys and quotas.
- Bad data: pause scheduled runs, preserve raw runs, correct with tasks and notes, do not silently rewrite evidence.
- Credential leak: rotate AUTH_SECRET, API keys and provider keys, force re-login.

## Routine
Weekly: review alerts, accuracy flags, competitor movement. Monthly: restore test, access review, provider cost review.
