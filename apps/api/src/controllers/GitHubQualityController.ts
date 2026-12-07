import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { TEST_CATALOG } from '@procureflow/test-catalog';
type Risk={level:string;automatic:boolean;reasons:{file:string;risk:string}[]};
type Plan={risk?:Risk;changed:string[];selected:{file:string;reasons:string[];testIds:string[]}[];unmapped:string[]};
const {selectImpact,classifyRisk}=require(path.resolve(__dirname,'../../../../scripts/impact-selection.cjs')) as {selectImpact:(files:string[],catalog:unknown)=>Plan;classifyRisk:(files:string[],catalog:unknown)=>Risk};
type Connection={token:string;repo:string;branch:string;login:string;expires:number;preview?:Plan&{base:string;head:string};requests:Map<string,{head:string;created:number}>};
const connections=new Map<string,Connection>();
const workflow='quality.yml';
const repoPattern=/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const shaPattern=/^[a-f0-9]{40}$/;
function session(req:Request){if(!req.user?.sessionId)throw {status:403,message:'Sign in with a valid ERP session to connect GitHub.'};return req.user.sessionId;}
async function github(token:string,method:'GET'|'POST',endpoint:string,data?:unknown,params?:object){
 try{
  return (await axios.request({method,url:'https://api.github.com'+endpoint,data,params,maxRedirects:0,timeout:15000,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})).data;
 }catch(e:any){
  const status=e.response?.status;
  if(method==='POST'&&endpoint.endsWith('/dispatches')&&[403,404].includes(status))throw {status:400,message:'GitHub refused the workflow dispatch. Verify your token targets this repository and grants Actions: Read and write (not just Read). Check that the workflow is active, then reconnect and analyze again.'};
  throw {status:status===401||status===403?400:status===404?404:status===422?422:502,message:status===401?'GitHub token is invalid or expired.':status===403?'GitHub denied access. Check repository access and Actions read/write permission.':status===404?'Repository, branch or ProcureFlow workflow not found. Check token access.':status===422?'GitHub rejected the request. Check the branch, workflow and input values.':'GitHub could not be reached. Try again.'};
 }
}
function current(req:Request){const key=session(req);const c=connections.get(key);if(!c||c.expires<Date.now()){connections.delete(key);throw {status:400,message:'Connect GitHub first.'};}return c;}
export class GitHubQualityController {
 static status(req:Request,res:Response,next:NextFunction){try{const key=session(req),c=connections.get(key);if(!c||c.expires<Date.now()){connections.delete(key);res.json({connected:false});return;}res.json({connected:true,repo:c.repo,branch:c.branch,login:c.login,preview:c.preview,requests:[...c.requests.keys()]});}catch(e){next(e);}}
 static async connect(req:Request,res:Response,next:NextFunction){try{
  const key=session(req);
  const {token,repo,branch}=req.body;
  if(typeof token!=='string'||token.length<10||token.length>512||typeof repo!=='string'||!repoPattern.test(repo)||typeof branch!=='string'||!branch.trim()||branch.length>250)throw {status:400,message:'Enter a GitHub token, owner/repository, and branch.'};
  const [user,repository,workflowInfo,commit]=await Promise.all([
    github(token,'GET','/user'),github(token,'GET','/repos/'+repo),github(token,'GET','/repos/'+repo+'/actions/workflows/'+workflow),github(token,'GET','/repos/'+repo+'/commits/'+encodeURIComponent(branch))
  ]);
  if(workflowInfo.state!=='active')throw {status:400,message:'The quality workflow is not active.'};
  if(!commit.sha)throw {status:400,message:'Branch not found.'};
  const canonical=repository.full_name;
  if(typeof canonical!=='string'||!repoPattern.test(canonical))throw {status:400,message:'Invalid repository response.'};
  for(const [id,c] of connections)if(c.expires<Date.now())connections.delete(id);
  connections.set(key,{token,repo:canonical,branch,login:user.login,expires:Date.now()+8*3600000,requests:new Map()});
  res.json({connected:true,repo:canonical,branch,login:user.login});
 }catch(e){next(e);}}
 static disconnect(req:Request,res:Response,next:NextFunction){try{connections.delete(session(req));res.json({connected:false});}catch(e){next(e);}}
 static async analyze(req:Request,res:Response,next:NextFunction){try{
  const c=current(req);const prefix='/repos/'+c.repo;
  const head=await github(c.token,'GET',prefix+'/commits/'+encodeURIComponent(c.branch));
  let base=req.body?.base;
  if(base!=null&&base!==''&&(typeof base!=='string'||!shaPattern.test(base)))throw {status:400,message:'Baseline must be a full 40-character commit SHA.'};
  if(!base){
   const history=await github(c.token,'GET',prefix+'/actions/workflows/'+workflow+'/runs',undefined,{branch:c.branch,event:'workflow_dispatch',status:'success',per_page:1});
   base=history.workflow_runs?.[0]?.head_sha||head.parents?.[0]?.sha;
  }
  if(!base||!shaPattern.test(base)||!shaPattern.test(head.sha))throw {status:400,message:'No previous commit is available. Enter a baseline SHA.'};
  let changed:string[]=[];
  if(base!==head.sha){
   const cmp=await github(c.token,'GET',prefix+'/compare/'+base+'...'+head.sha);
   if(cmp.merge_base_commit?.sha!==base)throw {status:400,message:'Baseline is not an ancestor of this branch. Enter a valid previous commit SHA.'};
   if(!Array.isArray(cmp.files)||cmp.files.length>=300)throw {status:400,message:'Change list is unavailable or exceeds 299 files. Select a closer baseline.'};
   changed=cmp.files.flatMap((f:any)=>[f.filename,...(f.previous_filename?[f.previous_filename]:[])]);
  }
  // Load catalog at the exact commit, not the local checkout.
  const remote=await github(c.token,'GET',prefix+'/contents/packages/test-catalog/src/catalog.json',undefined,{ref:head.sha});
  const catalog=JSON.parse(Buffer.from(remote.content,'base64').toString('utf8'));
  const plan={...selectImpact(changed,catalog),risk:classifyRisk(changed,catalog),base,head:head.sha};
  c.preview=plan;res.json(plan);
 }catch(e){next(e);}}
 static async trigger(req:Request,res:Response,next:NextFunction){try{
  const c=current(req),p=c.preview;
  if(!p||req.body?.head!==p.head||req.body?.base!==p.base)throw {status:409,message:'Analyze changes first and use the current preview.'};
  if(!p.selected.length)throw {status:400,message:'No mapped test suites for these changes. Review unmapped files before running.'};
  if(c.requests.size>=100)throw {status:429,message:'Session execution limit reached. Reconnect GitHub.'};
  const latest=await github(c.token,'GET','/repos/'+c.repo+'/commits/'+encodeURIComponent(c.branch));
  if(latest.sha!==p.head)throw {status:409,message:'Branch changed since preview. Analyze again.'};
  const id=randomUUID();
  await github(c.token,'POST','/repos/'+c.repo+'/actions/workflows/'+workflow+'/dispatches',{ref:c.branch,inputs:{base_sha:p.base,head_sha:p.head,request_id:id}});
  c.requests.set(id,{head:p.head,created:Date.now()});
  res.status(202).json({requestId:id,status:'queued',head:p.head});
 }catch(e){next(e);}}
 static async history(req:Request,res:Response,next:NextFunction){try{
  const c=current(req),prefix='/repos/'+c.repo;
  const data=await github(c.token,'GET',prefix+'/actions/workflows/'+workflow+'/runs',undefined,{branch:c.branch,per_page:20});
  res.json((data.workflow_runs||[]).map((r:any)=>({id:r.id,status:r.status,conclusion:r.conclusion,htmlUrl:r.html_url,title:r.display_title,event:r.event,head:r.head_sha,createdAt:r.created_at})));
 }catch(e){next(e);}}
 static async run(req:Request,res:Response,next:NextFunction){try{
  const c=current(req);const id=String(req.params.id);const pending=c.requests.get(id);
  if(!pending)throw {status:404,message:'Unknown execution reference in this session.'};
  const prefix='/repos/'+c.repo;
  const list=await github(c.token,'GET',prefix+'/actions/workflows/'+workflow+'/runs',undefined,{branch:c.branch,event:'workflow_dispatch',per_page:100});
  const run=list.workflow_runs?.find((r:any)=>r.display_title==='ProcureFlow selective test '+id);
  if(!run){res.json({requestId:id,status:Date.now()-pending.created>300000?'not_found':'queued'});return;}
  const artifacts=run.status==='completed'?await github(c.token,'GET',prefix+'/actions/runs/'+run.id+'/artifacts'):null;
  res.json({requestId:id,runId:run.id,status:run.status,conclusion:run.conclusion,htmlUrl:run.html_url,artifacts:(artifacts?.artifacts||[]).map((a:any)=>({id:a.id,name:a.name,expired:a.expired,url:'https://github.com/'+c.repo+'/actions/runs/'+run.id+'/artifacts/'+a.id}))});
 }catch(e){next(e);}}
}
