import React, { useEffect, useState } from 'react';
import { Github, Link2, GitCompare, Play, RefreshCw, ExternalLink, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { api } from '../../services/api';
type Plan={risk?:{level:string;automatic:boolean;reasons:{file:string;risk:string}[]};base:string;head:string;changed:string[];selected:{file:string;reasons:string[];testIds:string[]}[];unmapped:string[]};
type Run={requestId:string;status:string;conclusion?:string;htmlUrl?:string;artifacts?:{id:number;name:string;url:string;expired:boolean}[]};
const button='px-3 py-2 text-xs rounded font-medium flex items-center gap-2 disabled:opacity-50';
const field='w-full rounded border border-[#E0E5DF] bg-white px-3 py-2 text-sm';
export const GitHubQuality:React.FC=()=>{
 const [repo,setRepo]=useState('Samxxr007/ProcureFlow-Procurement-Purchase-Management-ERP'),[branch,setBranch]=useState('main'),[token,setToken]=useState(''),[baseline,setBaseline]=useState('');
 const [connection,setConnection]=useState<any>(null),[plan,setPlan]=useState<Plan|null>(null),[runs,setRuns]=useState<Run[]>([]),[working,setWorking]=useState(''),[error,setError]=useState('');
 const [history,setHistory]=useState<any[]>([]),[runError,setRunError]=useState(''),[runNotice,setRunNotice]=useState(''),[pollError,setPollError]=useState('');
 const active=(r:Run)=>!['completed','not_found'].includes(r.status);
 const fetchHistory=async()=>{try{const {data}=await api.get('/qa/github/history');setHistory(data);}catch(e){fail(e);}};
 useEffect(()=>{if(!connection){setHistory([]);return;}void fetchHistory();const timer=setInterval(fetchHistory,15000);return()=>clearInterval(timer);},[connection]);
 const fail=(e:any)=>setError(e.response?.data?.error||'Request failed. Please try again.');
 const load=async()=>{try{const {data}=await api.get('/qa/github/status');setConnection(data.connected?data:null);if(data.connected){setRepo(data.repo);setBranch(data.branch);setPlan(data.preview||null);setRuns((data.requests||[]).map((requestId:string)=>({requestId,status:'queued'})));}}catch(e){fail(e);}};
 useEffect(()=>{load();},[]);
 const connect=async(e:React.FormEvent)=>{e.preventDefault();setWorking('connect');setError('');try{const {data}=await api.post('/qa/github/connect',{repo,branch,token});setConnection(data);setToken('');setPlan(null);setRuns([]);}catch(e){fail(e);}finally{setWorking('');}};
 const disconnect=async()=>{setWorking('disconnect');setError('');setRunError('');setRunNotice('');setPollError('');try{await api.delete('/qa/github/connection');setConnection(null);setPlan(null);setRuns([]);setToken('');}catch(e){fail(e);}finally{setWorking('');}};
 const analyze=async()=>{setWorking('analyze');setError('');setRunError('');setRunNotice('');setPlan(null);try{const {data}=await api.post('/qa/github/analyze',{base:baseline||undefined});setPlan(data);}catch(e){fail(e);}finally{setWorking('');}};
 const trigger=async()=>{if(!plan)return;setWorking('run');setError('');setRunError('');setRunNotice('');try{const {data}=await api.post('/qa/github/run',{base:plan.base,head:plan.head});setRuns(v=>[data,...v]);setRunNotice('GitHub accepted your test request. Waiting for the workflow run to appear below.');void fetchHistory();}catch(e:any){setRunError(e.response?.data?.error||'Could not submit the test request. Check the API connection and try again.');}finally{setWorking('');}};
 const refresh=async()=>{const pending=runs.filter(active);if(!pending.length)return;try{const updated=await Promise.all(pending.map(r=>api.get('/qa/github/runs/'+r.requestId).then(r=>r.data)));setRuns(v=>v.map(r=>updated.find(u=>u.requestId===r.requestId)||r));setPollError('');if(updated.some(r=>r.status==='completed'))void fetchHistory();}catch(e:any){setPollError(e.response?.data?.error||'Could not refresh execution status. Retrying automatically.');}};
 const pendingIds=runs.filter(active).map(r=>r.requestId).join(',');
 useEffect(()=>{if(!pendingIds)return;const timer=setInterval(refresh,5000);void refresh();return()=>clearInterval(timer);},[pendingIds]);
 return <div className="space-y-5">
  <PageHeader title="GitHub Selective Testing" subtitle="Connect your repository, preview impacted suites and automatic testing for critical changes; manual execution for routine changes."/>
  {error&&<div role="alert" className="border border-red-200 bg-red-50 rounded p-3 text-xs text-red-700">{error}</div>}
  <section className="bg-white border border-[#E0E5DF] rounded-lg p-5 space-y-4">
   <div className="flex items-center justify-between"><h2 className="font-bold text-sm flex gap-2 items-center"><Github size={18}/> Repository authorization</h2><span className={'text-xs font-mono '+(connection?'text-green-700':'text-[#727D75]')}>{connection?'CONNECTED':'NOT CONNECTED'}</span></div>
   {connection?<div className="flex items-center gap-3 flex-wrap"><ShieldCheck size={18} className="text-green-700"/><div className="flex-1 text-sm"><strong>{connection.repo}</strong><div className="text-xs text-[#727D75]">@{connection.login} · {connection.branch}</div></div><button className={button+' border'} disabled={!!working} onClick={disconnect}>Disconnect</button></div>:
   <form onSubmit={connect} className="space-y-3">
    <div className="grid md:grid-cols-2 gap-3"><label className="text-xs font-medium">Repository (owner/name)<input className={field} required value={repo} onChange={e=>setRepo(e.target.value)}/></label><label className="text-xs font-medium">Branch<input className={field} required value={branch} onChange={e=>setBranch(e.target.value)}/></label></div>
    <label className="text-xs font-medium block">GitHub personal access token<input className={field} type="password" required autoComplete="off" value={token} onChange={e=>setToken(e.target.value)} placeholder="github_pat_..."/></label>
    <p className="text-xs text-[#727D75]">Create a fine-grained token for this repository with Contents: Read and Actions: Read and write. The token is kept only in the server-side ERP session, never displayed or saved in browser storage.</p>
    <div className="flex gap-3 items-center"><button type="submit" disabled={!!working} className={button+' bg-[#426B53] text-white'}><Link2 size={14}/>{working==='connect'?'Verifying…':'Authorize GitHub'}</button><a className="underline text-xs text-[#426B53]" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">Create token <ExternalLink size={11} className="inline"/></a></div>
   </form>}
  </section>
  {connection&&<section className="bg-white border border-[#E0E5DF] rounded-lg p-5 space-y-4">
   <h2 className="font-bold text-sm flex items-center gap-2"><GitCompare size={17}/> Change analysis</h2>
   <label className="block text-xs font-medium">Baseline commit SHA (optional)<input className={field} value={baseline} onChange={e=>{setBaseline(e.target.value);setPlan(null);}} placeholder="Last successful manual run or previous commit"/></label>
   <button className={button+' border border-[#426B53] text-[#426B53]'} disabled={!!working} onClick={analyze}><RefreshCw size={14}/>{working==='analyze'?'Analyzing…':'Analyze GitHub changes'}</button>
   {plan&&<>
    <div className="grid grid-cols-3 gap-3">{[['Changed files',plan.changed.length],['Selected suites',plan.selected.length],['Unmapped files',plan.unmapped.length]].map(([label,value])=><div key={label} className="border rounded p-3"><div className="text-xs text-[#727D75]">{label}</div><div className="text-xl font-mono font-bold">{value}</div></div>)}</div>
    <div className="text-xs font-mono break-all">Baseline: {plan.base}<br/>Commit: {plan.head}</div>
    {plan.risk&&<div className="border rounded p-3 text-xs"><strong>Risk: {plan.risk.level}</strong> · {plan.risk.automatic?"Automatic selective testing":"Manual testing"}<div className="text-[#727D75] mt-1">{plan.risk.reasons.map(r=>r.file+" ("+r.risk+")").join(" · ")}</div></div>}
    <h3 className="text-xs font-bold">Selected suites and reasons</h3>
    {plan.selected.length===0?<p className="text-xs text-[#727D75]">No mapped tests for this change. No tests will run.</p>:<div className="divide-y border rounded">{plan.selected.map(t=><div key={t.file} className="p-3 text-xs"><div className="font-mono font-bold break-all">{t.file}</div><div className="text-[#727D75]">{t.reasons.join(' · ')}</div></div>)}</div>}
    {plan.unmapped.length>0&&<details className="text-xs text-amber-800"><summary>Unmapped changes — no coverage claimed ({plan.unmapped.length})</summary><ul className="list-disc pl-5 mt-2">{plan.unmapped.map(f=><li key={f}>{f}</li>)}</ul></details>}
    {plan.changed.length>0&&<details className="text-xs"><summary>All changed files ({plan.changed.length})</summary><ul className="list-disc pl-5 mt-2">{plan.changed.map(f=><li key={f}>{f}</li>)}</ul></details>}
    <button className={button+' bg-[#426B53] text-white'} disabled={!!working||!plan.selected.length||runs.some(active)} onClick={trigger}><Play size={14}/>{working==='run'?'Dispatching…':'Run selected tests on GitHub'}</button>
    {runError&&<div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700"><strong>Test request failed.</strong> {runError}</div>}
    {working==='run'&&<p role="status" className="text-sm">Submitting selected tests to GitHub…</p>}
    {runNotice&&<p role="status" className="text-sm text-green-800">{runNotice}</p>}
    <a href={'https://github.com/'+connection.repo+'/actions/workflows/quality.yml'} target="_blank" rel="noreferrer" className="text-xs underline text-[#426B53]">Open GitHub Actions <ExternalLink size={11} className="inline"/></a>
   </>}
  </section>}
  {runs.length>0&&<section className="bg-white border border-[#E0E5DF] rounded-lg p-5 space-y-3"><div className="flex items-center justify-between"><h2 className="font-bold text-sm">GitHub execution reports</h2><button onClick={refresh} className={button+' border'}><RefreshCw size={13}/>Refresh</button></div>{pollError&&<p role="alert" className="text-xs text-red-700">{pollError}</p>}{runs.map(r=><div key={r.requestId} className="border rounded p-3 space-y-2 text-xs"><div className="flex justify-between gap-2"><span className="font-mono">{r.requestId.slice(0,8)}</span><strong className={r.conclusion==='failure'?'text-red-700':'text-[#426B53]'}>{r.conclusion||r.status}</strong></div>{r.status==='not_found'&&<p className="text-amber-800">GitHub accepted the request but no matching run appeared within five minutes. Check GitHub Actions before retrying.</p>}{r.htmlUrl&&<a href={r.htmlUrl} target="_blank" rel="noreferrer" className="underline text-[#426B53] block">Open GitHub run and quality summary</a>}{r.artifacts?.filter(a=>!a.expired).map(a=><a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="underline text-[#426B53] block">Download {a.name}</a>)}</div>)}</section>}
  {connection&&<section className="bg-white border border-[#E0E5DF] rounded-lg p-5 space-y-3"><div className="flex items-center justify-between"><h2 className="font-bold text-sm">Repository execution history</h2><button onClick={fetchHistory} className={button+' border'}><RefreshCw size={13}/>Refresh history</button></div>{history.length===0?<p className="text-xs text-[#727D75]">No workflow runs found.</p>:history.map(r=><div key={r.id} className="border rounded p-3 text-xs flex justify-between gap-2"><div><div className="font-medium">{r.title}</div><div className="font-mono text-[#727D75]">{r.event==="workflow_dispatch"?"Manual":"Automatic"} · {r.head?.slice(0,12)} · {r.conclusion||r.status}</div></div><a href={r.htmlUrl} target="_blank" rel="noreferrer" className="underline text-[#426B53]">View report</a></div>)}</section>}
 </div>;
};
