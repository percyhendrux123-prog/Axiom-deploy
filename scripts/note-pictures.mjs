// Builds the note share cards, the delegation diagram and the check log in the site look: ink ground, stone text,
// Geist and Geist Mono. Tan, cream or stone is never a ground (DESIGN.md); tests/no-tan.test.mjs enforces it.
//   python3 scripts/note_plates.py /tmp/plates && node scripts/note-pictures.mjs /tmp/plates
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const plates = process.argv[2];
const b64 = (p) => readFileSync(p).toString('base64');
const font = (f) => `url(data:font/woff2;base64,${b64(new URL(`safe/assets/fonts/${f}`, root))}) format('woff2')`;
const CSS = `@font-face{font-family:G;font-weight:100 900;src:${font('geist-latin-wght-normal.woff2')}}
@font-face{font-family:M;font-weight:100 900;src:${font('geist-mono-latin-wght-normal.woff2')}}
*{box-sizing:border-box;margin:0}body{background:#121316;color:#dedad1;font:400 24px/1.45 G}
.p{display:flex;flex-direction:column}.top,.bot{display:flex;justify-content:space-between;align-items:center;font:500 var(--s)/1.3 M;letter-spacing:.12em;text-transform:uppercase;color:#96928a}
.top b{color:#f1ede4;font-weight:600;letter-spacing:.3em}.top{padding-bottom:var(--g);border-bottom:1px solid #4a4b50}.bot{margin-top:auto;padding-top:var(--g);border-top:1px solid #2c2d31}.bot b{color:#dedad1;font-weight:500}
h1{font-weight:640;letter-spacing:-.035em;line-height:1.08;color:#f1ede4}strong{color:#f1ede4;font-weight:600}
.og{width:1200px;height:630px;padding:60px 72px 52px;--s:17px;--g:26px}.og h1{font-size:88px;margin:54px 0 26px}.og .d{font-size:36px;line-height:1.3;color:#dedad1}.og .n{font-size:26px;color:#96928a;margin-top:18px}
.po{width:1080px;height:1350px;padding:70px 96px 76px;--s:20px;--g:26px}.po .im{margin:52px auto 0;padding:14px;border:1px solid #4a4b50}.po img{display:block}.po .cap{display:flex;justify-content:space-between;margin-top:22px;font-size:20px;color:#96928a}.po h1{margin-top:46px}.po .d{margin-top:20px;font-size:36px;line-height:1.32}
.dg>*{flex:none}.dg{width:1200px;height:1500px;padding:44px 64px 40px;--s:16px;--g:18px}.dg h1{font-size:43px;margin:24px 0 6px}.dg .sub{font-size:21px;color:#cdc8bd}.dg .ch{text-align:center;margin-top:18px;font:600 16px/1.4 M;letter-spacing:.18em;text-transform:uppercase;color:#f1ede4}.dg .a{text-align:center;font-size:18px;color:#96928a}
.bx{border:1.5px solid #cdc8bd;padding:11px 16px 13px;font-size:19.5px;line-height:1.36}.bx.f{background:#1e1f23}.bx i{display:block;font:500 14px/1.5 M;letter-spacing:.12em;text-transform:uppercase;color:#96928a;margin-bottom:3px}.row{display:flex;gap:16px;align-items:flex-start}.row>*{flex:1}.dg svg{display:block}.mid{text-align:center;font-size:20px;color:#cdc8bd;margin:14px 0}
.lg{width:1200px;height:900px;padding:44px 64px 40px;--s:15px;--g:18px}.lg h1{font-size:40px;margin:26px 0 10px}.lg .d{font-size:20px;color:#cdc8bd}.lg .n{font-size:17px;color:#96928a}.lg table{width:100%;border-collapse:collapse;margin-top:20px;font:400 15.5px/1.3 M}.lg th{text-align:left;font-weight:500;font-size:13px;letter-spacing:.12em;color:#96928a;padding:0 0 9px;border-bottom:1px solid #96928a}.lg td{height:43px;border-bottom:1px solid #2c2d31;color:#dedad1}.lg td.r{font-weight:600;letter-spacing:.06em}.lg td.y{color:#f1ede4;font-weight:700}.lg u{display:inline-block;height:14px;background:#6b6c70;vertical-align:-2px}`;
const top = (r) => `<div class="top"><b>AXIOM</b><span>${r}</span></div>`;
const wide = (n, h, d, l) => `<div class="p og">${top(`Notes on practice · Essay ${n}`.trim())}<h1>${h}</h1><p class="d">${d}</p><p class="n">${l}</p><div class="bot"><b>P. K. Stewart</b><span>deployaxiom.com/notes</span></div></div>`;
const tall = (id, size, h, d, c1, c2, foot) => `<div class="p po"><div class="top"><span><b>AXIOM</b> &nbsp;|&nbsp; Notes on practice</span><span>01 / 08</span></div><div class="im"><img src="data:image/png;base64,${b64(`${plates}/${id}.png`)}"${id === 'the-outcome' ? '' : ' width="858"'}></div><div class="cap"><span>${c1}</span><span>${c2}</span></div><h1 style="font-size:${size}px">${h}</h1><p class="d">${d}</p><div class="bot"><b>P. K. Stewart</b><span style="text-transform:none;letter-spacing:0">${foot}</span></div></div>`;
const bx = (i, t, c = '') => `<div class="bx ${c}"><i>${i}</i>${t}</div>`;
const diagram = `<div class="p dg">${top('Field note · Delegation')}
<h1>One front door. Four model families. Boundaries in code.</h1><p class="sub">Agent to agent and agent to human, across separate clients, not one company's chat.</p>
<p class="ch">Telegram · Discord · iMessage · Voice line</p><p class="a">how people reach it (A2H)</p>
<svg width="1072" height="34"><path d="M536 3l8 14-8 14-8-14z" fill="#cdc8bd"/></svg>
<div class="row"><div style="flex:2.5">${bx('Main agent · Claude Opus', "<strong>Front door.</strong> Takes the owner's intent, plans, routes, checks the evidence and reports one answer. Holds the send and post approval inside written limits; money, new prices and first contact stay with the owner.", 'f')}</div>
<div>${bx('Jev · Observer', 'Structured decisions only. It advises and never acts.<br>Tested on 120 synthetic cases: caught every approval.')}</div></div>
<svg width="1072" height="42" stroke="#cdc8bd" stroke-width="2" fill="none"><path d="M536 2V30M173 30V16H899V30"/><g fill="#cdc8bd" stroke="none"><path d="M165 28h16l-8 12zM528 28h16l-8 12zM891 28h16l-8 12z"/></g></svg>
<div class="row">${bx('Helpers · By list', '<strong>General helper.</strong> Claude Sonnet. Research, reading, summaries.<br><strong>Production agent.</strong> Claude. Client content and files in its own Space.<br>The list is checked first.')}
${bx('Builders · By card', '<strong>Code builder</strong> and read-only code reviewer: OpenAI.<br><strong>One copy lane:</strong> OpenAI writes for one client, Claude reviews.<br>Written brief out, evidence back.<br>Client data stays on Claude.')}
${bx('Own lanes · Never helpers', '<strong>Client responders.</strong> Claude. Each client thread has its own.<br><strong>Grok, read-only:</strong> thinking partner, voice line, X research.<br><strong>Local model:</strong> isolated sandbox, offline tests.<br>Personal agents stay private.')}</div>
<p class="mid">Every helper loses the send tool, memory, scheduling and further delegation.</p>
<div class="row">${bx('Separate workspaces · Cua Spaces', "Agents can each get their own sandboxed Linux computer. Each one is pinned to its own Space, so it can't reach the others or the host.")}
${bx('Client agents · A2A', "Clients run their own agents on their own machines. They talk to our main agent by text and work cards, across organizations, under each client's rules.")}</div>
<div style="margin-top:16px">${bx('Gates that run in code', 'Client sends and posts pass a lock. Flagged messages go to the owner first with an ID and a risk level; HIGH needs the ID repeated. Hours, STOP and do-not-contact are checked before each send, and each send is logged once.<br><strong>Under it:</strong> subscription first with API keys as fallback, and watchers on clients, devices and queues every 5 to 60 minutes.', 'f')}</div>
<div style="margin-top:16px">${bx('Sidenote · Evals decide, not taste', 'Whether helpers beat one main agent depends on the task. Independent research and code split well. Dependent work that shares context stays in one loop. So we test before we switch: seven delegation and boundary tests passed before routing went live. Scoring the same tasks both ways, one loop against helpers, is next.')}</div>
<div class="bot"><b style="text-transform:none;letter-spacing:0">Observed, not inferred.</b><span>P. K. Stewart · Oct 28, 2026</span></div></div>`;
// Rows transcribed from the redacted record behind the original plate. # is a covered detail.
const ROWS = [['19:09', 'birthday', 'text', 'WAITING', 'outside client window (Wed 19:09 local)'], ['19:10', 'birthday', 'text', 'WAITING', 'outbound in the last 72 h'], ['19:11', 'month 3', 'text', 'AWAITING YES', '#: referral line'], ['19:11', 'birthday', 'text', 'SENT', 'message id #'], ['19:16', 'month 3', 'text', 'HELD', 'care-pause tag'], ['19:16', 'month 3', 'text', 'HELD', 'DND on'], ['19:16', 'approval', '-', 'APPROVED', 'exact reply "send HIGH #" recorded'], ['19:18', 'month 4', 'text', 'NOT RESENT', 'same text already in the thread'], ['19:18', 'month 3', 'text', 'SENT', 'after the exact reply'], ['19:22', 'month 1', 'email', 'SKIPPED', 'no email on the record']];
const log = `<div class="p lg">${top('Client care · Check log')}<h1>Before anything sends, it is checked.</h1><p class="d">An excerpt from the sender's own log: the test run the evening before go-live.</p><p class="n">Two test contacts. One was exempt from the hours check so the test could finish that night.</p>
<table><tr><th width="92">TIME<th width="140">CONTACT<th width="120">STEP<th width="104">CHANNEL<th width="170">RESULT<th>REASON RECORDED</tr>${ROWS.map(([t, s, c, r, w]) => `<tr><td>${t}<td>${s === 'approval' ? 'approver' : '<u style="width:96px"></u>'}<td>${s}<td>${c}<td class="r${/SENT$|APPROVED/.test(r) && r !== 'NOT RESENT' ? ' y' : ''}">${r}<td>${w.replace('#', '<u style="width:64px"></u>')}</tr>`).join('')}</table>
<div class="bot"><b style="text-transform:none;letter-spacing:0">Example record. Client details removed.</b><span>Deploy Axiom · Observed, not inferred</span></div></div>`;
const shots = [
  ['assets/notes/shared-memory-is-the-wrong-name-og.png', 1, wide('', 'Shared Memory Is the Wrong Name', 'One record, need to know.', 'Which part each agent is handed, and why.')],
  ['assets/notes/weights-og.png', 1, wide('05', 'Weights', 'A model learns the way an athlete preps.', 'Run the week, measure the miss, trace it to its cause,<br>adjust a little, and run it again.')],
  ['assets/notes/the-gap-is-the-user-og.png', 1, wide('04', 'The Gap Is the User', 'The potential is there. The user is the gap.', "What an update can't ship: knowing what good looks like,<br>the gates around the model, and the discipline to run it.")],
  ['assets/notes/left-foot-right-foot-og.png', 1, tall('left-foot-right-foot', 84, 'ChatGPT or Claude', 'Left foot : right foot', 'The job site. Every tool already on hand.', 'Charpente, Pl. I · 1763', 'A note on choosing tools')],
  ['assets/notes/the-gathering-og.png', 1, tall('the-gathering', 84, 'A2A: The Gathering', 'Two people wake up in an empty room and all they hear is a voice.', 'Two figures, one hall, one voice between them.', 'Kircher, Phonurgia Nova · 1673', 'A note on agents talking to agents')],
  ['assets/notes/the-outcome-og.png', 1, tall('the-outcome', 96, 'The Outcome', 'It’s never the moment that we’re aiming for. It’s the outcome.', 'A clock and its works, drawn to be read.', 'Horlogerie · Encyclopédie · 1765', 'A note on planning')],
  ['assets/notes/the-gap-is-the-user-fig1.jpg', 1, diagram],
  ['assets/field-reports/check-log.png', 2, log],
];
const browser = await chromium.launch();
for (const [path, scale, html] of shots) {
  const page = await browser.newPage({ deviceScaleFactor: scale });
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${CSS}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  const el = page.locator('.p');
  const over = await el.evaluate((e) => [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth]);
  if (over.some((v) => v > 0)) throw new Error(`${path}: text runs past the edge by ${over}`);
  await el.screenshot({ path: fileURLToPath(new URL(path, root)), ...(path.endsWith('.jpg') ? { type: 'jpeg', quality: 84 } : {}) });
  console.log(path); await page.close();
}
await browser.close();
