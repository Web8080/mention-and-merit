# Architecture

## Shape
Single deployable Node.js service with zero runtime dependencies. Static frontend in public, REST API in src/server.js, domain engine in src/engine.js, persistence boundary in src/db.js.

## Why zero dependencies
Fast install, small attack surface, works on Render, Fly, Docker, a VPS or Vercel serverless wrapper. Node 22.5+ provides node:sqlite and node:test.

## Components
- Frontend: white full-width dashboard, mature SVG charts, rail navigation
- API: auth, generic CRUD, overview, prompt run, prompt research, assistant, CSV export, health
- Engine: provider interface, mock provider, HTTP provider stubs gated by env keys, confidence intervals, accuracy checker, citation taxonomy, sentiment drivers, fan-out
- Database: SQLite locally, JSON fallback, Postgres schema and migration boundary

## Data flow
Prompt -> provider runs -> runs, mentions and citations persisted -> overview aggregates -> gaps become tasks -> report narrative reviewed by a human -> remeasure.

## Scaling path
Move persistence to Postgres, add queue workers for scheduled runs, object storage for raw answers, Redis for rate limits, and provider-specific adapters behind the same interface.
