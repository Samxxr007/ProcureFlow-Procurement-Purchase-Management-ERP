import { describe,it,expect,vi,afterEach } from 'vitest';
import axios from 'axios';
import request from 'supertest';
import { app } from '../../apps/api/src/app';
import { TEST_CATALOG } from '@procureflow/test-catalog';
const {selectImpact,classifyRisk}=require('../../scripts/impact-selection.cjs');
const base='1'.repeat(40),head='2'.repeat(40),repo='Samxxr007/ProcureFlow-Procurement-Purchase-Management-ERP';
describe('GitHub impact selection',()=>{
 it('automatically tests critical payment changes without selecting unrelated suites',()=>{
  const files=['apps/api/src/services/PaymentService.ts'];
  expect(classifyRisk(files,TEST_CATALOG)).toMatchObject({level:'CRITICAL',automatic:true});
  expect(selectImpact(files,TEST_CATALOG).selected.map((t:any)=>t.file)).toEqual(['tests/integration/payments.test.ts']);
 });
 it('automatically tests important goods-receipt changes',()=>{
  expect(classifyRisk(['apps/api/src/services/GoodsReceiptService.ts'],TEST_CATALOG)).toMatchObject({level:'IMPORTANT',automatic:true});
 });
 it('keeps routine documentation and styling changes manual',()=>{
  expect(classifyRisk(['README.md','apps/web/src/index.css'],TEST_CATALOG)).toMatchObject({level:'ROUTINE',automatic:false});
 });

 it('selects only mapped suites for a narrow source change',()=>{
  const p=selectImpact(['apps/api/src/services/PaymentService.ts'],TEST_CATALOG);
  expect(p.selected.map((r:any)=>r.file)).toContain('tests/integration/payments.test.ts');
  expect(p.selected.map((r:any)=>r.file)).not.toContain('tests/unit/workflows/WorkflowService.test.ts');
  expect(p.unmapped).toEqual([]);
 });
 it('reports unmapped changes without falling back to full suite',()=>{
  const p=selectImpact(['README.md'],TEST_CATALOG);
  expect(p.selected).toEqual([]);expect(p.unmapped).toEqual(['README.md']);
 });
 it('selects a changed test file directly',()=>{
  expect(selectImpact(['tests/integration/github-auth.test.ts'],TEST_CATALOG).selected[0].file).toBe('tests/integration/github-auth.test.ts');
 });
});
describe('GitHub app-triggered workflow API',()=>{
 afterEach(()=>vi.restoreAllMocks());
 it('requires an authenticated admin',async()=>{
  expect((await request(app).get('/api/qa/github/status')).status).toBe(401);
  const login=await request(app).post('/api/auth/login').send({email:'alice@procureflow.com',password:'Employee@123'});
  expect((await request(app).get('/api/qa/github/status').set('Authorization','Bearer '+login.body.accessToken)).status).toBe(403);
 });
 it('authorizes, previews, dispatches once, and retrieves the matching report',async()=>{
  const login=await request(app).post('/api/auth/login').send({email:'admin@procureflow.com',password:'Admin@123'});
  expect(login.status).toBe(200);
  const auth='Bearer '+login.body.accessToken;
  let id='',dispatches=0,denyDispatch=true;
  vi.spyOn(axios,'request').mockImplementation(async (opts:any)=>{
   const url=opts.url as string;
   let data:any;
   if(url.endsWith('/user'))data={login:'Samxxr007'};
   else if(url.endsWith('/repos/'+repo))data={full_name:repo};
   else if(url.endsWith('/actions/workflows/quality.yml'))data={state:'active'};
   else if(url.endsWith('/commits/main'))data={sha:head,parents:[{sha:base}]};
   else if(url.includes('/compare/'))data={merge_base_commit:{sha:base},files:[{filename:'apps/api/src/services/PaymentService.ts'}]};
   else if(url.includes('/contents/'))data={content:Buffer.from(JSON.stringify(TEST_CATALOG)).toString('base64')};
   else if(url.endsWith('/dispatches')){dispatches++;if(denyDispatch)throw {response:{status:403}};id=opts.data.inputs.request_id;expect(opts.data.inputs.head_sha).toBe(head);data={};}
   else if(url.endsWith('/runs'))data={workflow_runs:id?[{id:42,display_title:'ProcureFlow selective test '+id,status:'completed',conclusion:'success',html_url:'https://github.com/'+repo+'/actions/runs/42'}]:[]};
   else if(url.endsWith('/artifacts'))data={artifacts:[{id:43,name:'report',expired:false}]};
   else throw Error('Unexpected request '+url);
   return {data};
  });
  const post=(path:string,body:object)=>request(app).post('/api/qa/github/'+path).set('Authorization',auth).send(body);
  const connected=await post('connect',{repo,branch:'main',token:'github_pat_mock_only'});
  expect(connected.status).toBe(200);expect(JSON.stringify(connected.body)).not.toContain('github_pat_mock_only');
  const analysis=await post('analyze',{});
  expect(analysis.status).toBe(200);expect(analysis.body.selected.length).toBeGreaterThan(0);expect(dispatches).toBe(0);
  expect((await post('run',{base,head:'3'.repeat(40)})).status).toBe(409);
  const denied=await post('run',{base,head});expect(denied.status).toBe(400);expect(denied.body.error).toContain('Actions: Read and write');
  const status=await request(app).get('/api/qa/github/status').set('Authorization',auth);expect(status.body.requests).toEqual([]);
  denyDispatch=false;const run=await post('run',{base,head});expect(run.status).toBe(202);expect(dispatches).toBe(2);
  const report=await request(app).get('/api/qa/github/runs/'+run.body.requestId).set('Authorization',auth);
  expect(report.body.conclusion).toBe('success');expect(report.body.artifacts[0].name).toBe('report');
  expect((await request(app).delete('/api/qa/github/connection').set('Authorization',auth)).status).toBe(200);
 });
});
