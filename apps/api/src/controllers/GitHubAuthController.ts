import { Request, Response } from 'express';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import axios from 'axios';
import { prisma } from '../prisma';
import { AuthService } from '../services/AuthService';
const config = () => ({
  id: process.env.GITHUB_CLIENT_ID,
  secret: process.env.GITHUB_CLIENT_SECRET,
  callback: process.env.GITHUB_CALLBACK_URL,
  origin: process.env.APP_ORIGIN || 'http://localhost:5173'
});
const options = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/api/auth/github' };
const cookie = (req: Request, key: string) => req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith(key+'='))?.slice(key.length+1);
const equal = (a:string,b:string) => a.length===b.length && timingSafeEqual(Buffer.from(a),Buffer.from(b));
const pending = new Map<string,{expires:number,result:Awaited<ReturnType<typeof AuthService.issueSession>>}>();
export class GitHubAuthController {
 static status(_req:Request,res:Response) { const c=config(); res.json({enabled:Boolean(c.id && c.secret && c.callback)}); }
 static start(_req:Request,res:Response) {
  const c=config();
  if (!c.id || !c.secret || !c.callback) {res.status(503).json({error:'GitHub sign-in is not configured.'});return;}
  const state=randomBytes(32).toString('hex');
  res.cookie('pf_gh_state',state,{...options,maxAge:600000});
  const q=new URLSearchParams({client_id:c.id,redirect_uri:c.callback,scope:'user:email',state});
  res.redirect('https://github.com/login/oauth/authorize?'+q);
 }
 static async callback(req:Request,res:Response) {
  const c=config();const state=cookie(req,'pf_gh_state');
  res.clearCookie('pf_gh_state',options);
  const fail=()=>res.redirect(c.origin+'/login?github=failed');
  if(!c.id||!c.secret||!c.callback||!state||typeof req.query.state!=='string'||!equal(state,req.query.state)||typeof req.query.code!=='string'){fail();return;}
  try {
   const token=await axios.post('https://github.com/login/oauth/access_token',{client_id:c.id,client_secret:c.secret,code:req.query.code,redirect_uri:c.callback},{headers:{Accept:'application/json'},timeout:10000});
   if(!token.data.access_token) throw Error('OAuth token missing');
   const emails=await axios.get('https://api.github.com/user/emails',{headers:{Authorization:'Bearer '+token.data.access_token,Accept:'application/vnd.github+json'},timeout:10000});
   const verified=(emails.data as {email:string;verified:boolean;primary:boolean}[]).filter(e=>e.verified && e.primary);
   const account=verified[0] && await prisma.user.findUnique({where:{email:verified[0].email.toLowerCase()}});
   if(!account?.isActive){fail();return;}
   const result=await AuthService.issueSession(account,req.ip);
   for(const [key,value] of pending) if(value.expires<Date.now()) pending.delete(key);
   const ticket=randomBytes(32).toString('hex');pending.set(ticket,{expires:Date.now()+60000,result});
   res.cookie('pf_gh_ticket',ticket,{...options,maxAge:60000});
   res.redirect(c.origin+'/login?github=complete');
  } catch {fail();}
 }
 static exchange(req:Request,res:Response) {
  const ticket=cookie(req,'pf_gh_ticket');res.clearCookie('pf_gh_ticket',options);
  const entry=ticket && pending.get(ticket);if(ticket)pending.delete(ticket);
  if(!entry||entry.expires<Date.now()){res.status(401).json({error:'GitHub sign-in expired.'});return;}
  res.set('Cache-Control','no-store').json(entry.result);
 }
}
