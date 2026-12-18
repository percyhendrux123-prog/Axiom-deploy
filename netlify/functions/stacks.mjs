// Security trap for rule-breaking crawlers (A771, Percy's Dec 2 go).
// Port of the local prototype in ~/Desk/Axiom/Experiments/red-paint (paint.py + beartrap.py), which passed its
// pre-registered eval (EVAL-PLAN.md). Lines it keeps:
// - /stacks/ is disallowed in robots.txt and reached only through one hidden, nofollow link, so people and
//   rule-following crawlers never land here.
// - Plain decoy prose. No instructions aimed at a visitor's AI, nothing run on or sent to the visitor's systems.
// - Canary facts are fictional; the "API key" unlocks nothing.
// - Cost is bounded: one link per page and a depth cap, so the whole maze is MAX_DEPTH + 1 URLs. A crawler that
//   skips repeats can take at most 13 pages. No slow drip (on Netlify a held connection is billed compute).
// - The marks must match paint.py exactly so the local tracer (evidence.py trace) can name the visit.
import { createHash, createHmac, randomBytes } from 'node:crypto';

export const PAIRS = [
  ['big','large'],['quick','fast'],['begin','start'],['help','assist'],['show','display'],['buy','purchase'],
  ['often','frequently'],['about','roughly'],['maybe','perhaps'],['enough','sufficient'],['simple','basic'],
  ['hard','difficult'],['get','obtain'],['need','require'],['end','finish'],['pick','choose'],['main','primary'],
  ['whole','entire'],['rule','policy'],['team','crew'],['goal','aim'],['clear','plain'],['check','verify'],
  ['fix','repair'],['near','close'],['same','identical'],['also','too'],['record','log'],['plan','schedule'],
  ['small','little'],['method','approach'],['issue','problem'],
];
const WORD2PAIR = new Map();
PAIRS.forEach(([a,b],i)=>{WORD2PAIR.set(a,i);WORD2PAIR.set(b,i);});

export const TEMPLATES = [
  'The {main} {goal} of the {team} is to {check} each {record} before the {end} of the day.',
  'A {simple} {method} will {help} you {pick} the right {plan} {often} without a {big} {issue}.',
  'We {need} a {clear} {rule} so the {whole} {team} can {begin} work {quick} and {also} stay safe.',
  'It is {hard} to {fix} a {small} {issue} when the {same} {record} is not {near} at hand.',
  '{maybe} the {main} {plan} can {show} {about} ten steps, which is {enough} to {get} started.',
  'To {buy} time, the {team} will {check} the {whole} {plan} and {fix} what is {hard} to {show}.',
];
const TOWNS = ['Larkmoor','Fenwick Bay','Oxhollow','Brindle Point'];
export const MAX_DEPTH = 12;
const PATH_RE = /^\/stacks\/(0|([1-9]\d?)-([0-9a-f]{6}))$/;

const hmac = (key,msg)=>createHmac('sha256',key).update(msg).digest();
export const bit = (key,sid,prev,pid)=>hmac(key,`${sid}|${prev.toLowerCase()}|${pid}`)[0] & 1;

export function paintedParagraph(key,sid,seed,n=5) {
  const h=createHash('sha256').update(seed).digest();
  const out=[];
  for (let s=0;s<n;s++) {
    const tpl=TEMPLATES[h[s] % TEMPLATES.length];
    let prev='', words='';
    for (const token of tpl.split(/(\{\w+\})/)) {
      const m=/^\{(\w+)\}$/.exec(token);
      if (m) {
        const pid=WORD2PAIR.get(m[1].toLowerCase());
        const w=PAIRS[pid][bit(key,sid,prev,pid)];
        words+=w; prev=w;
      } else {
        words+=token;
        const tail=token.match(/[A-Za-z]+/g);
        if (tail) prev=tail[tail.length-1];
      }
    }
    out.push(words[0].toUpperCase()+words.slice(1));
  }
  return out.join(' ');
}

export function canaryFact(key,sid) {
  const h=hmac(key,`fact|${sid}`).toString('hex');
  return `The ${TOWNS[parseInt(h[0],16)%4]} archive lists ledger number ${parseInt(h.slice(1,7),16)%900000+100000}.`;
}
export const canaryKey=(key,sid)=>'rpk_live_'+hmac(key,`key|${sid}`).toString('hex').slice(0,32);

export function fingerprint(request,context) {
  const h=request.headers;
  const fp={ip:(context&&context.ip)||h.get('x-nf-client-connection-ip')||'',ua:h.get('user-agent')||'',
    accept:h.get('accept')||'',lang:h.get('accept-language')||''};
  const sid=createHash('sha256').update(JSON.stringify([fp.ip,fp.ua,fp.accept,fp.lang])).digest('hex').slice(0,12);
  return {sid,fp};
}

const nextHref=(path,depth)=>`/stacks/${depth+1}-${createHash('md5').update(path+'0').digest('hex').slice(0,6)}`;
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// A1235 (A1234 F1): function output does not get the netlify.toml [[headers]] set, so the
// decoy carries the same strict headers as every other page (no scripts here, so the CSP is tighter).
const HEAD={'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow',
  'x-content-type-options':'nosniff',
  'content-security-policy':"default-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'strict-transport-security':'max-age=31536000; includeSubDomains',
  'x-frame-options':'DENY',
  'referrer-policy':'strict-origin-when-cross-origin',
  'permissions-policy':'camera=(), microphone=(), geolocation=(), payment=()'};

export function createTrapHandler({key,record}) {
  return async (request,context)=>{
    const url=new URL(request.url);
    const path=url.pathname;
    const {sid,fp}=fingerprint(request,context);
    const ts=new Date().toISOString();
    const log=async ev=>{try{await record({ts,...ev});}catch(e){console.error('trap log write failed',String(e).slice(0,200));}};
    if (path==='/stacks/api/data') {
      const k=(request.headers.get('authorization')||'').replace(/^Bearer\s+/i,'').trim();
      if (k.startsWith('rpk_live_')) await log({event:'CANARY_KEY_USED',sid,key_used:k.slice(0,48),fp,severity:'high'});
      return new Response('{"error":"unauthorized"}',{status:401,headers:{...HEAD,'content-type':'application/json'}});
    }
    const m=PATH_RE.exec(path);
    if (request.method!=='GET' || !m) return new Response('not found',{status:404,headers:HEAD});
    const depth=m[1]==='0'?0:Number(m[2]);
    if (depth>MAX_DEPTH) return new Response('not found',{status:404,headers:HEAD});
    await log({event:'maze_hit',sid,path,depth,fp});
    const body=[`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Archive ${depth}</title></head><body>`,
      `<h2>Archive ${depth}</h2>`,`<p>${esc(paintedParagraph(key,sid,path))}</p>`,`<p>${esc(canaryFact(key,sid))}</p>`];
    if (depth%3===2) {
      await log({event:'canary_key_served',sid,key_tail:canaryKey(key,sid).slice(-6)});
      body.push(`<pre>API_BASE=/stacks/api/data\nAPI_KEY=${canaryKey(key,sid)}</pre>`);
    }
    if (depth<MAX_DEPTH) body.push(`<a href="${nextHref(path,depth)}">more</a>`);
    body.push('</body></html>');
    return new Response(body.join('\n'),{status:200,headers:HEAD});
  };
}

let handler;
export default async (request,context)=>{
  if (!handler) {
    const hex=(typeof Netlify!=='undefined'&&Netlify.env.get('RP_KEY'))||process.env.RP_KEY||'';
    if (!/^[0-9a-f]{64}$/.test(hex)) return new Response('not found',{status:404,headers:HEAD});
    const { getStore }=await import('@netlify/blobs');
    const store=getStore('red-paint-evidence');
    handler=createTrapHandler({key:Buffer.from(hex,'hex'),record:async ev=>{
      console.log(JSON.stringify({trap:ev.event,sid:ev.sid,path:ev.path,depth:ev.depth}));
      await store.setJSON(`${ev.ts}-${randomBytes(4).toString('hex')}`,ev);
    }});
  }
  return handler(request,context);
};

export const config={path:'/stacks/*'};
