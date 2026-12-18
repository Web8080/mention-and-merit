# Deployment

## Local
npm start, then open http://localhost:3000. Demo login is in README. Change it before sharing.

## Docker
docker compose up --build. Data persists in the mm-data volume.

## Render
Use render.yaml blueprint or create a Web Service from this repo. Build: npm run build. Start: npm start. Health: /api/health. Set AUTH_SECRET and DEMO_PASSWORD. Add a persistent disk and set DB_PATH to the disk path, or move to Postgres.

## Fly.io
fly launch --no-deploy, create a volume, mount it to /app/data, set secrets with fly secrets set AUTH_SECRET=..., then fly deploy.

## Vercel
vercel.json and api/index.js are included for serverless evaluation. SQLite file persistence is not durable on Vercel. Use Postgres or another hosted database before production on Vercel.

## Cloudflare
Use Cloudflare Pages for the marketing site and put this app on Render, Fly or a VPS behind Cloudflare DNS and HTTPS. Cloudflare Workers would require replacing node:sqlite with D1 and is a separate port.

## Production checklist
Strong AUTH_SECRET, demo password changed or demo user removed, HTTPS, backups, provider keys in secret store, PROVIDER_MODE set intentionally, domain connected, email SPF DKIM DMARC configured separately, monitoring on /api/health.
