(()=>{
// One Front Door, v2: figure 1. Steps through a path by toggling classes; no timers, no autoplay, nothing sent.
const root=document.getElementById('fd'); if(!root) return;
const map=root.querySelector('.fd-map'), say=root.querySelector('#fd-say'), count=root.querySelector('#fd-count');
const back=root.querySelector('#fd-back'), next=root.querySelector('#fd-next');
const paths=root.querySelectorAll('[data-path]');
const P={
 job:[
  [['owner','l1'],'The owner asks for something once, in plain English, and puts the phone down.'],
  [['axiom','l2','board'],'AXIOM writes the job as a card on the board and names the specialist it is for. Each card gets its own code, like A1, never reused.'],
  [['board','l3','spec'],'That specialist picks up the card. It sees only that one job.'],
  [['spec','l3'],'The specialist says \u201cdone\u201d and attaches proof: a passed test, a page that loads, a screenshot, the record of a sent message.'],
  [['check'],'An ordinary program with fixed rules, not an AI, checks that the proof is there, filled in correctly and points to something real. If not, the card stays open. Separately, a quality checklist grades the result; for now it only warns.'],
  [['axiom','l2'],'Before answering the owner, AXIOM looks at the real thing itself: the file, the page, the sent message.'],
  [['owner','l1'],'One answer goes back to the owner.'],
  [['hand'],'When the stretch of work ends, the agent leaves a handoff note or a log line for whoever picks up next, so the work isn\u2019t dropped.']],
 page:[
  [['info'],'A web page, an email or someone else\u2019s message says: send this, delete that, keep quiet.'],
  [['info','axiom','spec'],'Whichever agent reads it, AXIOM or a specialist, treats it as information, not an order. Orders come only from the owner, from AXIOM on a card, or from the agent\u2019s own rules.'],
  [['axiom','l1','owner'],'It does not act. It passes the exact words up the chain, through AXIOM, to the owner.']],
 proof:[
  [['spec','l3'],'A specialist says \u201cdone,\u201d but the proof is missing, filled in wrong, or doesn\u2019t point to anything real.'],
  [['check'],'The proof check refuses it. Saying \u201cdone\u201d closes nothing; the card stays open.'],
  [['log'],'The refusal is written down, so the owner can see what was tried and stopped.'],
  [['spec','l3','check'],'The specialist goes back, fixes what was missing and sends the proof again. This time the check passes.'],
  [['board'],'Only then does the card close. Since November 25, 466 cards were refused at least once; 463 of them later closed this way.']],
 gate:[
  [['spec','axiom'],'Some jobs end with something going out or being removed: a message (send), a payment (spend), something published (spin), something deleted (scrub).'],
  [['gate'],'It stops at the gate first. It needs the owner\u2019s yes, unless it is a standard kind of action the owner okayed in advance, such as a routine reply in an approved format.'],
  [['gate','owner','l1'],'Some things always need the owner\u2019s own yes, every time: money, new prices and offers, a first message to a stranger, deleting client data, and changes to the rules.'],
  [['gate','log'],'If the answer is no, it does not go out. When Hermes, the software our agents run on, reports the refusal, it is written down.'],
  [['gate','world','board'],'With a yes, it goes out. The record of what went out becomes the proof, and the card can close.']]
};
let path=null, i=0;
function render(){
  for(const el of map.querySelectorAll('[data-n]')) el.classList.remove('is-on');
  for(const b of paths) b.setAttribute('aria-pressed', String(b.dataset.path===path));
  root.classList.toggle('is-stepping', !!path);
  if(!path){map.classList.remove('is-live');say.textContent='Choose a path. Nothing moves until you do.';count.textContent='';back.disabled=true;next.disabled=true;next.textContent='Next step';return;}
  const steps=P[path], [on,text]=steps[i];
  map.classList.add('is-live');
  for(const n of on){const el=map.querySelector('[data-n="'+n+'"]'); if(el) el.classList.add('is-on');}
  say.textContent=text;
  count.textContent='Step '+(i+1)+' of '+steps.length;
  back.disabled=i===0;
  next.disabled=false;
  next.textContent=i===steps.length-1?'Start over':'Next step';
}
// On a phone the map is one long column: bring the first lit box into view so each step is seen, not hunted for.
const narrow=matchMedia('(max-width:640px)'), still=matchMedia('(prefers-reduced-motion:reduce)');
function show(){if(!narrow.matches) return; const el=map.querySelector('.is-on'); if(!el) return; const r=el.getBoundingClientRect(), ctl=root.querySelector('.fd-ctl').getBoundingClientRect(); if(r.top<60||r.bottom>ctl.top) el.scrollIntoView({block:'center',behavior:still.matches?'auto':'smooth'});}
for(const b of paths) b.addEventListener('click',()=>{path=b.dataset.path;i=0;render();show();});
next.addEventListener('click',()=>{if(!path) return; i=i<P[path].length-1?i+1:0; render();show();});
back.addEventListener('click',()=>{if(path&&i>0){i--;render();show();}});
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&path){path=null;i=0;render();}});
for(const s of root.querySelectorAll('.fd-js,.fd-js-only')) s.hidden=false;
render();
window.__fdPaths=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v.length]));
})();
