import { app } from '../apps/api/src/app';
import { ScenarioRunner } from '../apps/api/src/testing/ScenarioRunner';
import { prisma } from '../apps/api/src/prisma';
import fs from 'node:fs';
async function main() {
 const [scenario,environment,out]=process.argv.slice(2);
 if(process.env.QA_ISOLATED_WORKER!=='true' || process.env.NODE_ENV!=='test')throw Error('Isolated worker required');
 const result=await ScenarioRunner.runScenarios(app,scenario,environment==='vulnerable'?'vulnerable':'standard');
 fs.writeFileSync(out,JSON.stringify(result));
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>prisma.$disconnect());
