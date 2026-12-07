import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { prisma } from '../prisma';
import { AUTH_SCENARIOS, TEST_CATALOG } from '@procureflow/test-catalog';
import { RegressionIntelligenceService } from './RegressionIntelligenceService';
import { ExecutionMode } from '@procureflow/shared';
const exec=promisify(execFile);
const root=path.resolve(__dirname,'../../../..');
const options={cwd:root,timeout:120000,maxBuffer:8*1024*1024};
let busy=false;
async function isolated<T>(fn:(dir:string,env:NodeJS.ProcessEnv,db:PrismaClient)=>Promise<T>):Promise<T>{
 if(busy)throw {status:409,message:'Another isolated test execution is running.'};
 busy=true;
 let dir:string|undefined, db:PrismaClient|undefined;
 try {
  dir=await mkdtemp(path.join(tmpdir(),'procureflow-qa-'));
  const dbPath=path.join(dir,'qa.db'), url='file:'+dbPath;
  const env={...process.env,DATABASE_URL:url,NODE_ENV:'test',QA_ISOLATED_WORKER:'true'};
  await exec(process.execPath,['-e',"const {DatabaseSync}=require('node:sqlite');const fs=require('node:fs');const db=new DatabaseSync(process.argv[1]);db.exec(fs.readFileSync(process.argv[2],'utf8'));db.close()",dbPath,path.join(root,'prisma/migrations/0001_initial/migration.sql')],{...options,env});
  await exec(process.execPath,['--import','tsx','prisma/seed.ts'],{...options,env});
  db=new PrismaClient({datasources:{db:{url}}});
  return await fn(dir,env,db);
 } finally {
  if(db)await db.$disconnect();
  if(dir)await rm(dir,{recursive:true,force:true});
  busy=false;
 }
}
export class IsolatedQualityService {
 static async scenarios(scenarioId:string,environment:'standard'|'vulnerable'){
  if(scenarioId!=='ALL'&&!AUTH_SCENARIOS.some(s=>s.scenarioId===scenarioId))throw {status:400,message:'Unknown scenario.'};
  return isolated(async(dir,env,db)=>{
   const output=path.join(dir,'summary.json');
   await exec(process.execPath,['--import','tsx','scripts/qa-worker.ts',scenarioId,environment,output],{...options,env});
   const result=JSON.parse(await readFile(output,'utf8'));
   const run=await db.testRun.findUniqueOrThrow({where:{id:result.testRunId},include:{scenarioResults:true,defects:true}});
   await prisma.$transaction(async tx=>{
    const {scenarioResults,defects,...data}=run;
    await tx.testRun.create({data});
    for(const row of scenarioResults)await tx.testScenarioResult.create({data:row});
    for(const row of defects)await tx.defect.create({data:{...row,defectId:row.defectId+'-'+run.id.slice(-8)}});
    if(environment==='standard'&&scenarioId==='ALL')await tx.testExecutionHistory.create({data:{commitHash:run.commitHash||'unknown',testId:'TC-SCENARIO-AUTH-ALL',outcome:run.failedTests?'FAILED':'PASSED',durationMs:run.durationMs}});
   });
   return result;
  });
 }
 static async regression(mode?:ExecutionMode){
  const selection=await RegressionIntelligenceService.selectRegressionTests(undefined,mode);
  return isolated(async(dir,env)=>{
   const selected=new Set(selection.predictions.filter(p=>p.selectionDecision==='SELECTED').map(p=>p.testId));
   const paths=[...new Set(TEST_CATALOG.filter(t=>selected.has(t.testId)).map(t=>t.filePath))];
   // A selected file executes every test in that file; reflect this in the recorded scope.
   for(const t of TEST_CATALOG)if(paths.includes(t.filePath))selected.add(t.testId);
   const filters=selection.recommendedMode==='FULL'||selection.recommendedMode==='SHADOW'?[]:paths;
   const run=await prisma.testRun.create({data:{mode:selection.recommendedMode,status:'RUNNING',commitHash:selection.commitHash,totalTests:TEST_CATALOG.length,selectedTests:selected.size,environment:'standard'}});
   const started=Date.now(),out=path.join(dir,'vitest.json');
   let executionError='';
   try {await exec(process.execPath,['node_modules/vitest/vitest.mjs','run',...filters,'--reporter=json','--outputFile='+out],{...options,env});}
   catch(err:any){executionError=String(err.message).slice(0,1000);}
   let report:any;
   try{report=JSON.parse(await readFile(out,'utf8'));}catch{}
   let passed=0,failed=0,blocked=0;
   await prisma.$transaction(async tx=>{
    for(const t of TEST_CATALOG){
     const file=report?.testResults?.find((r:any)=>r.name.replace(/\\/g,'/').endsWith(t.filePath));
     const executed=selected.has(t.testId);
     const outcome=!executed?'SKIPPED':!file?'BLOCKED':file.status==='passed'?'PASSED':'FAILED';
     const durationMs=file?Math.max(0,Math.round((file.endTime||0)-(file.startTime||0))):0;
     if(outcome==='PASSED')passed++;else if(outcome==='FAILED')failed++;else if(outcome==='BLOCKED')blocked++;
     await tx.testCaseResult.create({data:{testRunId:run.id,testId:t.testId,outcome,durationMs,errorMessage:outcome==='FAILED'?String(file?.message||'Suite failed').slice(0,2000):outcome==='BLOCKED'?executionError:null}});
     if(outcome==='PASSED'||outcome==='FAILED')await tx.testExecutionHistory.create({data:{commitHash:selection.commitHash,testId:t.testId,outcome,durationMs}});
    }
    await tx.testRun.update({where:{id:run.id},data:{status:failed||blocked||!report?.success?'FAILED':'COMPLETED',passedTests:passed,failedTests:failed,blockedTests:blocked,skippedTests:TEST_CATALOG.length-selected.size,durationMs:Date.now()-started,completedAt:new Date()}});
   });
   const saved=await prisma.testRun.findUniqueOrThrow({where:{id:run.id},include:{results:true}});
   if(selection.recommendedMode==='SHADOW'){
    const predicted=new Set(selection.predictions.filter(p=>p.criticality==='CRITICAL'||p.featureScore>0||p.probability>=0.35).map(p=>p.testId));
    const predictedPaths=new Set(TEST_CATALOG.filter(t=>predicted.has(t.testId)).map(t=>t.filePath));
    for(const t of TEST_CATALOG)if(predictedPaths.has(t.filePath))predicted.add(t.testId);
    const failures=saved.results.filter(r=>r.outcome==='FAILED');
    const caught=failures.filter(r=>predicted.has(r.testId)).length;
    return {...saved,shadow:{plannedTests:predicted.size,totalTests:TEST_CATALOG.length,failures:failures.length,caught,recall:failures.length?caught/failures.length:null}};
   }
   return saved;
  });
 }
}
