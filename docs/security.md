# Security

- Passwords hashed with scrypt and per-user salt
- Signed bearer tokens with expiry, AUTH_SECRET required in production
- Roles: owner, admin, analyst, viewer, client-viewer. Writes require analyst or above. Users, API keys and webhooks require admin.
- API keys shown once, stored as SHA-256 hash. Webhook secrets stored hashed.
- Security headers: nosniff, referrer policy, frame deny
- No secrets in repo. Use .env locally and platform secret stores in production.
- Before public launch: set strong AUTH_SECRET, change demo password, enable HTTPS, add rate limiting at edge, backups, audit log, dependency scanning and provider terms review.
- Threats considered: credential stuffing, token theft, IDOR across workspaces, prompt injection in assistant, SSRF in webhooks, data leakage in exports. Workspace scoping hardening is the first security backlog item before multi-tenant paid launch.
