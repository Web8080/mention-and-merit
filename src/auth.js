'use strict';
const crypto = require('node:crypto');
const SECRET = process.env.AUTH_SECRET || 'dev-only-change-me-in-production';
function hashPassword(pw){ const salt=crypto.randomBytes(16).toString('hex'); const hash=crypto.scryptSync(pw,salt,64).toString('hex'); return `scrypt:${salt}:${hash}`; }
function verifyPassword(pw,stored){ if(!stored) return false; const [,salt,hash]=stored.split(':'); const test=crypto.scryptSync(pw,salt,64); return crypto.timingSafeEqual(test,Buffer.from(hash,'hex')); }
function sign(payload){ const body=Buffer.from(JSON.stringify({...payload,exp:Date.now()+1000*60*60*12})).toString('base64url'); const sig=crypto.createHmac('sha256',SECRET).update(body).digest('base64url'); return `${body}.${sig}`; }
function verify(token){ if(!token) return null; const [body,sig]=token.split('.'); if(!body||!sig) return null; const exp=crypto.createHmac('sha256',SECRET).update(body).digest('base64url'); if(sig.length!==exp.length||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(exp))) return null; const p=JSON.parse(Buffer.from(body,'base64url').toString()); return p.exp>Date.now()?p:null; }
const ROLES=['owner','admin','analyst','viewer','client-viewer'];
function canWrite(user){ return user && ['owner','admin','analyst'].includes(user.role); }
function isAdmin(user){ return user && ['owner','admin'].includes(user.role); }
module.exports={hashPassword,verifyPassword,sign,verify,ROLES,canWrite,isAdmin};
