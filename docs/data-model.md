# Data Model

Tables and resources: workspaces, users, brands, competitors, promptSets, prompts, runs, mentions, citations, sources, alerts, tasks, reports, contentBriefs, audits, products, segments, apiKeys, webhooks.

Each record has id, createdAt and updatedAt. SQLite stores JSON documents per table for v1 speed. migrations/postgres.sql provides the Postgres-ready equivalent with jsonb and GIN indexes. Normalise hot query fields when volume requires it.

Key relationships: workspace has users and brands. Brand has competitors, prompt sets, sources, alerts, tasks, reports, briefs, audits, products and segments. Prompt set has prompts. Prompt has runs. Run has mentions and citations.
