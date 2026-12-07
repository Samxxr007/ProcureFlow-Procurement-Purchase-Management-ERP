import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../../apps/api/src/app';
const previous={...process.env};
afterEach(()=>{for(const k of ['GITHUB_CLIENT_ID','GITHUB_CLIENT_SECRET','GITHUB_CALLBACK_URL','APP_ORIGIN']){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k];}});
describe('GitHub OAuth security',()=>{
 it('reports disabled without credentials and refuses authorization',async()=>{
  delete process.env.GITHUB_CLIENT_ID;delete process.env.GITHUB_CLIENT_SECRET;delete process.env.GITHUB_CALLBACK_URL;
  expect((await request(app).get('/api/auth/github/status')).body.enabled).toBe(false);
  expect((await request(app).get('/api/auth/github/start')).status).toBe(503);
 });
 it('issues a state cookie and rejects mismatched state or missing one-time ticket',async()=>{
  process.env.GITHUB_CLIENT_ID='test-client';process.env.GITHUB_CLIENT_SECRET='test-secret';process.env.GITHUB_CALLBACK_URL='http://localhost:5173/api/auth/github/callback';
  const r=await request(app).get('/api/auth/github/start');
  expect(r.status).toBe(302);expect(r.headers.location).toContain('github.com/login/oauth/authorize');
  expect(String(r.headers['set-cookie'])).toContain('HttpOnly');
  expect((await request(app).get('/api/auth/github/callback?state=wrong&code=invalid')).headers.location).toContain('github=failed');
  expect((await request(app).post('/api/auth/github/exchange')).status).toBe(401);
 });
});
