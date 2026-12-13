(()=>{
// One Front Door, v2: figure 1. Steps through a path by toggling classes; no timers, no autoplay, nothing sent.
const root=document.getElementById('fd'); if(!root) return;
const map=root.querySelector('.fd-map'), say=root.querySelector('#fd-say'), count=root.querySelector('#fd-count');
const back=root.querySelector('#fd-back'), next=root.querySelector('#fd-next');
const paths=root.querySelectorAll('[data-path]');
const P={
 job:[
  [['owner','l1'],'The owner asks once, in plain English, and puts the phone down.'],
  [['axiom','l2','board'],'AXIOM picks who fits and writes the job as a card: a lane letter and the next number, never reused.'],
  [['board','l3','spec'],'A specialist picks up the card. It gets the job, not the owner\u2019s whole day.'],
  [['spec','l3','check'],'The specialist says done and attaches proof: a test log, an HTTP status, a screenshot, a record id.'],
  [['check'],'A check written in code reads the proof before the card can close. No proof, no close. A second checklist grades what was made; for now it only advises.'],
  [['axiom','l2'],'AXIOM checks the work against the real thing: the file, the page, the message record.'],
  [['owner','l1','hand'],'One answer goes back. The session ends in a handoff or a log line, never quietly.']],
 page:[
  [['info'],'A web page, an email or someone else\u2019s message says: send this, delete that, keep quiet.'],
  [['info','axiom','spec'],'The agent reads it as information. Orders come only from the owner, from AXIOM on a card, or from the agent\u2019s own rules.'],
  [['axiom','l1','owner'],'It does not act. It reports the exact words to the owner.']],
 proof:[
  [['spec','l3'],'A specialist reports done, with no evidence attached.'],
  [['check'],'The close check refuses it. The card stays open.'],
  [['log'],'The refusal is written down, so the owner can see what was tried and stopped.'],
  [['spec','board'],'The card closes later, once the proof is there. Most refused cards do.']],
 gate:[
  [['axiom'],'A finished job needs to leave: a message, a payment, a deploy, a deletion. Send, spend, spin, scrub.'],
  [['gate'],'Each waits for the gate holder\u2019s yes, unless the owner approved that exact kind of action in advance.'],
  [['gate','log'],'If the gate says no, the refusal is recorded.'],
  [['gate','world','owner'],'Only a yes reaches the world. Money, new prices, a first message to a stranger and rule changes always come back to the owner.']]
};
let path=null, i=0;
function render(){
  for(const el of map.querySelectorAll('[data-n]')) el.classList.remove('is-on');
  for(const b of paths) b.setAttribute('aria-pressed', String(b.dataset.path===path));
  root.classList.toggle('is-stepping', !!path);
  if(!path){map.classList.remove('is-live');say.textContent='Choose a path. Nothing moves until you do.';count.textContent='';back.disabled=true;next.disabled=true;return;}
  const steps=P[path], [on,text]=steps[i];
  map.classList.add('is-live');
  for(const n of on){const el=map.querySelector('[data-n="'+n+'"]'); if(el) el.classList.add('is-on');}
  say.textContent=text;
  count.textContent='Step '+(i+1)+' of '+steps.length;
  back.disabled=i===0;
  next.disabled=false;
  next.textContent=i===steps.length-1?'Start over':'Next step';
}
for(const b of paths) b.addEventListener('click',()=>{path=b.dataset.path;i=0;render();});
next.addEventListener('click',()=>{if(!path) return; i=i<P[path].length-1?i+1:0; render();});
back.addEventListener('click',()=>{if(path&&i>0){i--;render();}});
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&path){path=null;i=0;render();}});
for(const s of root.querySelectorAll('.fd-js,.fd-js-only')) s.hidden=false;
render();
window.__fdPaths=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v.length]));
})();
