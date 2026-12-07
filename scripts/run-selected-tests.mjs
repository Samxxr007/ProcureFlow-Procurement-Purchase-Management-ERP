import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const plan=JSON.parse(fs.readFileSync('reports/test-plan.json','utf8'));
const paths=plan.mappedSuites;
if(!paths.length){
 fs.writeFileSync('reports/vitest.json',JSON.stringify({numTotalTests:0,numPassedTests:0,numFailedTests:0,testResults:[],success:true,noMappedTests:true},null,2));
 console.log('No mapped test suites. No regression tests executed. Review unmapped changed files.');
 process.exit(0);
}
const result=spawnSync(process.execPath,['node_modules/vitest/vitest.mjs','run',...paths,'tests/generated/change-contract.test.ts','--reporter=json','--outputFile=reports/vitest.json'],{stdio:'inherit'});
process.exit(result.status??1);
