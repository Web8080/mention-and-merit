# Testing Strategy

- Unit: confidence intervals, fan-out, accuracy checker, taxonomy, mock provider
- API integration: health, login, overview, prompt run persistence, unauthenticated block, frontend smoke
- Lint: em dash and obvious secret scan
- Build: required files present
- CI: GitHub Actions on push and pull request, Node 22, lint, test, build
- Manual release check: sign in, run prompt, create task, create API key, export CSV, mobile width, health endpoint
- Future: Playwright browser tests, provider contract tests with recorded fixtures, load test for scheduled runs
