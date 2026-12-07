import fs from 'node:fs';
const read=p=>{try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch{return null}};
const plan=read('reports/test-plan.json'),results=read('reports/vitest.json');
const report=['# ProcureFlow selective quality report','',
 '- Commit: '+(plan?.commit||process.env.HEAD_SHA||'unknown'),
 '- Baseline: '+(plan?.base||process.env.BASE_SHA||'unknown'),
 '- Status: '+(plan?.shouldRun===false?'Manual review required — routine changes; no tests executed':process.env.TEST_STATUS||'unknown'),
 '- Trigger: '+(plan?.trigger||'unknown'),
 '- Change risk: '+(plan?.risk?.level||'unknown'),
 '- Tests: '+(results?.numTotalTests??'not available'),
 '- Passed: '+(results?.numPassedTests??'not available'),
 '- Failed: '+(results?.numFailedTests??'not available'),
 '- Selected suites: '+(plan?.mappedSuites?.length??'not available'),
 '- Unmapped files: '+(plan?.unmapped?.length??'not available'),
 '', '## Selected suites',...(plan?.mappedSuites||[]).map(f=>'- '+f),
 '', '## Unmapped changed files',...(plan?.unmapped||[]).map(f=>'- '+f),
 '',results?.noMappedTests?'No mapped suites were executed; this is not a test coverage claim.':'Raw outcomes and generated contracts are included in the artifact.'].join('\n');
fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/summary.md',report);
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,report);
console.log(report);
