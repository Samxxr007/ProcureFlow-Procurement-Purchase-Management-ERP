import { describe,it,expect } from 'vitest';
import request from 'supertest';
import { app } from '../../apps/api/src/app';
async function login(email:string,password:string) {
 const r=await request(app).post('/api/auth/login').send({email,password});
 expect(r.status).toBe(200); return 'Bearer '+r.body.accessToken;
}
describe('Procurement lifecycle contracts',()=>{
 it('enforces approvals, cumulative receipts, invoice matching and audit access',async()=>{
  const emp=await login('diana@procureflow.com','Password123!');
  const mgr=await login('sarah@procureflow.com','Manager@123');
  const proc=await login('david@procureflow.com','Procure@123');
  const fin=await login('fiona@procureflow.com','Finance@123');
  const admin=await login('admin@procureflow.com','Admin@123');
  const post=(path:string,token:string,data:object={})=>request(app).post('/api'+path).set('Authorization',token).send(data);
  const pr=await post('/purchase-requests',emp,{title:'Lifecycle contract',justification:'Integration coverage',requiredDate:'2027-01-01',items:[{itemDescription:'Test widget',quantity:3,unitPrice:10}]});
  expect(pr.status).toBe(201);
  const id=pr.body.id;
  expect((await post('/purchase-requests/'+id+'/submit',emp)).status).toBe(200);
  expect((await post('/purchase-requests/'+id+'/transition',emp,{targetStatus:'APPROVED'})).status).toBe(400);
  expect((await post('/purchase-requests/'+id+'/approve',mgr)).status).toBe(200);
  expect((await request(app).get('/api/suppliers').set('Authorization',proc)).status).toBe(200);
  const po=await post('/purchase-orders',proc,{purchaseRequestId:id,supplierId:'seed-supp-1'});
  expect(po.status).toBe(201);
  const receipt=(quantity:number)=>post('/goods-receipts',proc,{purchaseOrderId:po.body.id,items:[{itemDescription:'Test widget',orderedQuantity:3,receivedQuantity:quantity}]});
  expect((await receipt(1)).body.status).toBe('PARTIAL');
  expect((await receipt(3)).status).toBe(400);
  expect((await receipt(2)).body.status).toBe('ACCEPTED');
  expect((await post('/invoices',fin,{invoiceNumber:'TEST-LIFECYCLE-'+Date.now(),purchaseOrderId:po.body.id,supplierId:'seed-supp-1',amount:31,dueDate:'2027-01-01'})).status).toBe(400);
  const inv=await post('/invoices',fin,{invoiceNumber:'TEST-LIFECYCLE-'+Date.now(),purchaseOrderId:po.body.id,supplierId:'seed-supp-1',amount:30,dueDate:'2027-01-01'});
  expect(inv.status).toBe(201);
  expect((await post('/invoices/'+inv.body.id+'/verify',fin)).status).toBe(200);
  expect((await request(app).get('/api/audit-events').set('Authorization',admin)).status).toBe(200);
  expect((await request(app).get('/api/audit-events').set('Authorization',emp)).status).toBe(403);
 });
});
