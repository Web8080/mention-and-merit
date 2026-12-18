# API Specification

Base: /api. JSON. Bearer token from login, or x-api-key for developer access.

- GET /api/health
- POST /api/auth/register {email,password,name,workspaceName}
- POST /api/auth/login {email,password}
- GET /api/me
- GET /api/overview?brandId=
- GET /api/engines
- POST /api/prompt-research {prompt}
- POST /api/run {brandId,prompt,samples,engines,persona,locale}
- POST /api/assistant {question,brandId}
- GET /api/export.csv
- CRUD: GET, POST, PATCH, DELETE on /api/{resource} and /api/{resource}/{id}
Resources: workspaces, users, brands, competitors, promptSets, prompts, runs, mentions, citations, sources, alerts, tasks, reports, contentBriefs, audits, products, segments, apiKeys, webhooks.

Errors: {error: string} with 400, 401, 403, 404, 409 or 500.
MCP readiness: expose run, overview, sources and tasks as tools over this API in a thin MCP server. Do not expose write tools to client-viewer roles.
