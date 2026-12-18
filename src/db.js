'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
let DatabaseSync;
try { ({ DatabaseSync } = require('node:sqlite')); } catch { DatabaseSync = null; }

const TABLES = {
  workspaces: ['name','type','whiteLabel','credits'],
  users: ['workspaceId','email','name','role','passwordHash'],
  brands: ['workspaceId','name','domain','aliases','locale','language','factBase'],
  competitors: ['brandId','name','domain'],
  promptSets: ['brandId','name','intent','funnel','persona','locale','language'],
  prompts: ['promptSetId','text','intent','funnel','estimatedDemand','fanOutOf'],
  runs: ['promptId','engine','model','locale','persona','runNumber','answer','mentioned','recommended','position','sentiment','confidence','createdAt'],
  mentions: ['runId','brandId','engine','promptText','sentiment','status','drivers','objections','reasons'],
  citations: ['runId','url','domain','sourceType','owner','authority','freshness'],
  sources: ['brandId','url','domain','sourceType','authority','gap','competitorOnly','outreachTarget'],
  alerts: ['brandId','name','type','threshold','channel','recipients','enabled','kind','frequency'],
  tasks: ['brandId','title','type','owner','dueDate','status','impact','beforeScore','afterScore'],
  reports: ['brandId','title','period','status','narrative','whiteLabel'],
  contentBriefs: ['brandId','title','promptText','status','outline','owner'],
  audits: ['brandId','url','checkType','status','finding','severity'],
  products: ['brandId','sku','name','price','visibility','accuracy','retailer'],
  segments: ['brandId','name','persona','locale','language','score'],
  apiKeys: ['workspaceId','name','keyHash','prefix','scopes','lastUsedAt'],
  webhooks: ['workspaceId','url','events','enabled','secretHash']
};

function id() { return crypto.randomUUID(); }
function now() { return new Date().toISOString(); }

class JsonDb {
  constructor(file) { this.file = file; this.data = {}; for (const t of Object.keys(TABLES)) this.data[t] = []; this.load(); }
  load() { if (fs.existsSync(this.file)) { try { Object.assign(this.data, JSON.parse(fs.readFileSync(this.file,'utf8'))); } catch {} } }
  save() { fs.mkdirSync(path.dirname(this.file), {recursive:true}); const tmp=this.file+'.tmp'; fs.writeFileSync(tmp, JSON.stringify(this.data,null,2)); fs.renameSync(tmp,this.file); }
  all(t){ return this.data[t].slice(); }
  get(t,i){ return this.data[t].find(r=>r.id===i)||null; }
  insert(t,row){ row.id=row.id||id(); row.createdAt=row.createdAt||now(); row.updatedAt=now(); this.data[t].push(row); this.save(); return row; }
  update(t,i,patch){ const r=this.get(t,i); if(!r) return null; Object.assign(r,patch,{updatedAt:now()}); this.save(); return r; }
  remove(t,i){ const n=this.data[t].length; this.data[t]=this.data[t].filter(r=>r.id!==i); this.save(); return this.data[t].length<n; }
}

class SqliteDb {
  constructor(file) {
    fs.mkdirSync(path.dirname(file), {recursive:true});
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
    for (const t of Object.keys(TABLES)) this.db.exec(`CREATE TABLE IF NOT EXISTS "${t}" (id TEXT PRIMARY KEY, data TEXT NOT NULL, createdAt TEXT, updatedAt TEXT)`);
  }
  all(t){ return this.db.prepare(`SELECT data FROM "${t}" ORDER BY createdAt`).all().map(r=>JSON.parse(r.data)); }
  get(t,i){ const r=this.db.prepare(`SELECT data FROM "${t}" WHERE id=?`).get(i); return r?JSON.parse(r.data):null; }
  insert(t,row){ row.id=row.id||id(); row.createdAt=row.createdAt||now(); row.updatedAt=now(); this.db.prepare(`INSERT INTO "${t}" (id,data,createdAt,updatedAt) VALUES (?,?,?,?)`).run(row.id,JSON.stringify(row),row.createdAt,row.updatedAt); return row; }
  update(t,i,patch){ const r=this.get(t,i); if(!r) return null; Object.assign(r,patch,{updatedAt:now()}); this.db.prepare(`UPDATE "${t}" SET data=?,updatedAt=? WHERE id=?`).run(JSON.stringify(r),r.updatedAt,i); return r; }
  remove(t,i){ return this.db.prepare(`DELETE FROM "${t}" WHERE id=?`).run(i).changes>0; }
}

function createDb() {
  if (process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgres')) {
    // Postgres-ready boundary: schema in docs/data-model.md and migrations/postgres.sql.
    // Runtime adapter intentionally fails loudly rather than silently losing data until pg driver is configured by deployer.
    if (!process.env.ALLOW_SQLITE_FALLBACK) throw new Error('DATABASE_URL is Postgres. Install/configure the Postgres adapter per docs/deployment.md, or unset DATABASE_URL for SQLite.');
  }
  const file = process.env.DB_PATH || path.join(__dirname,'..','data','mention-merit.sqlite');
  if (DatabaseSync && !file.endsWith('.json')) return new SqliteDb(file);
  return new JsonDb(file.replace(/\.sqlite$/,'.json'));
}
module.exports = { createDb, TABLES, id, now };
