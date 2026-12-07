// One selector shared by the API preview and the GitHub workflow.
function selectImpact(changed, catalog) {
 const files=[...new Set(changed)].sort();
 const selected=new Map();
 const add=(file,reason,id)=>{if(!selected.has(file))selected.set(file,{file,reasons:[],testIds:[]});const r=selected.get(file);if(!r.reasons.includes(reason))r.reasons.push(reason);if(id&&!r.testIds.includes(id))r.testIds.push(id);};
 const isShared=f=>/^(prisma\/|packages\/shared\/|apps\/api\/src\/(app\.ts|routes\/|middleware\/|prisma\.ts|config\/)|package(-lock)?\.json$|vitest\.config\.ts$)/.test(f);
 for(const f of files) {
   if(/^tests\/.*\.test\.[cm]?[jt]sx?$/.test(f) && !f.startsWith('tests/generated/'))add(f,'Changed test file');
   for(const t of catalog) {
     if(t.relatedSourceFiles.includes(f)||t.filePath===f) add(t.filePath,'Changed: '+f,t.testId);
     else if(isShared(f))add(t.filePath,'Shared dependency: '+f,t.testId);
   }
   if(/Auth(Service|Controller)|GitHubAuth|GitHubQuality|middleware\/auth|routes\/index|scripts\/(impact-selection|generate-ci-tests|run-selected-tests|ci-report)|\.github\/workflows\/quality/.test(f)){
      add('tests/integration/github-auth.test.ts','Authentication integration: '+f);
      add('tests/unit/github-impact.test.ts','GitHub integration: '+f);
   }
 }
 const covered=new Set(files.filter(f=>[...selected.values()].some(t=>t.reasons.some(r=>r.endsWith(f)))||selected.has(f)));
 return {changed:files,selected:[...selected.values()].sort((a,b)=>a.file.localeCompare(b.file)),unmapped:files.filter(f=>!covered.has(f))};
}
module.exports={selectImpact};
