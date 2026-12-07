// Generate executable contract tests for impacted source files; no arbitrary code generation.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const catalog = JSON.parse(fs.readFileSync('packages/test-catalog/src/catalog.json','utf8'));
const base = process.env.BASE_SHA;
let changed;
try {
  if (!base || !/^[a-f0-9]{40}$/.test(base) || /^0+$/.test(base)) throw Error();
  changed = execFileSync('git',['diff','--name-only',base,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
} catch {
  changed = execFileSync('git',['ls-files'],{encoding:'utf8'}).trim().split('\n');
}
const impacted = catalog.filter(t => t.relatedSourceFiles.some(f => changed.includes(f)) || changed.includes(t.filePath));
const existing = impacted.filter(t => fs.existsSync(t.filePath));
fs.mkdirSync('reports',{recursive:true});
fs.mkdirSync('tests/generated',{recursive:true});
fs.writeFileSync('reports/test-plan.json', JSON.stringify({commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),changed,impacted:impacted.map(t=>t.testId),mappedSuites:[...new Set(existing.map(t=>t.filePath))]},null,2));
fs.writeFileSync('tests/generated/change-contract.test.ts', `import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { app } from '../../apps/api/src/app';
import request from 'supertest';
describe('Generated change contracts', () => {
  it('health endpoint responds', async () => { expect((await request(app).get('/health')).status).toBe(200); });
  it('protected routes reject unauthenticated requests', async () => {
    for (const route of ['/api/users','/api/qa/overview','/api/purchase-requests','/api/payments']) expect((await request(app).get(route)).status).toBe(401);
  });
  for (const entry of ${JSON.stringify(impacted.map(t=>({id:t.testId,path:t.filePath})))}) {
    it('mapped regression suite exists: ' + entry.id, () => expect(fs.existsSync(entry.path)).toBe(true));
  }
});
`);
