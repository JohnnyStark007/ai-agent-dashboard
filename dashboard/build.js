// Jarvis dashboard builder. Reads an Obsidian vault (read-only) and writes a
// static index.html. No dependencies, no network, no AI.
//
// Run:  node dashboard/build.js [--vault <path>] [--date YYYY-MM-DD] [--out <file>]
//
// Vault path, in order of priority:
//   1. --vault <path>
//   2. VAULT_PATH environment variable
//   3. "vault" in config.local.json (git-ignored, for your real vault)
//   4. "vault" in config.json (defaults to the bundled sample-vault)

'use strict';
const fs = require('fs');
const path = require('path');

// ---- Settings ---------------------------------------------------------------
const ROOT = path.resolve(__dirname, '..');

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

function loadJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    if (e.code === 'ENOENT') return {};
    throw new Error(`Could not parse ${path.basename(file)}: ${e.message}`);
  }
}

const CONFIG = { ...loadJson(path.join(ROOT, 'config.json')), ...loadJson(path.join(ROOT, 'config.local.json')) };
const VAULT = path.resolve(ROOT, arg('vault') || process.env.VAULT_PATH || CONFIG.vault || 'sample-vault');
const TRACKS = CONFIG.tracks || [];
const NOTES = CONFIG.notes || {};
const SRC = {
  budget: path.join(VAULT, NOTES.budget || 'Weekly Budget.md'),
  priorities: path.join(VAULT, NOTES.priorities || 'Active Priorities.md'),
  daily: path.join(VAULT, NOTES.daily || '01 - Daily Notes'),
  schedule: path.join(VAULT, NOTES.schedule || 'Schedule.md'),
  posted: path.join(VAULT, NOTES.posted || 'Posted Log.md'),
};
const OUT = path.resolve(ROOT, arg('out') || path.join('dashboard', 'index.html'));
const POSTED_LABEL = CONFIG.postedLabel || 'Content posted';

if (!fs.existsSync(VAULT)) {
  console.error(`Vault folder not found: ${VAULT}\nSet it with --vault, VAULT_PATH, or config.local.json.`);
  process.exit(1);
}

// ---- Helpers ----------------------------------------------------------------
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY = 86400000;

const ymd = (dt) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
const addDays = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
const daysBetween = (a, b) => Math.round((ymd(b) - ymd(a)) / DAY);
const monthIdx = (s) => MONTHS.indexOf(String(s).slice(0, 3).toLowerCase());
const fmtDate = (dt) => `${DAYS[dt.getDay()]} ${MONTHS[dt.getMonth()][0].toUpperCase()}${MONTHS[dt.getMonth()].slice(1)} ${dt.getDate()}`;
const fmtNum = (n) => (Math.round(n * 10) / 10).toString();

function parseYmd(s) {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Markdown inline -> safe HTML (wikilinks, bold, italics, code).
function md(s) {
  let t = esc(s);
  t = t.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]]+)\]\]/g, '$1');
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return t;
}
const plain = (s) => String(s).replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]]+)\]\]/g, '$1').replace(/[*`]/g, '').trim();

function read(file) {
  try { return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); } catch { return null; }
}

// Lines of the section that starts with a heading matching `re`, up to the next heading of the same or higher level.
function section(text, re) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^#{1,6} /.test(l) && re.test(l));
  if (start < 0) return null;
  const level = lines[start].match(/^#+/)[0].length;
  const out = [];
  for (let i = start + 1; i < lines.length; i++) {
    const h = lines[i].match(/^(#+) /);
    if (h && h[1].length <= level) break;
    out.push(lines[i]);
  }
  return out;
}

// Markdown table rows (cells trimmed). tableRows skips header and separator; tableHeader returns the header.
const splitRow = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
function tableRows(lines) {
  const rows = lines.filter((l) => /^\s*\|/.test(l)).map(splitRow);
  return rows.filter((r, i) => i > 0 && !r.every((c) => /^:?-*:?$/.test(c)));
}
function tableHeader(lines) {
  const first = lines.find((l) => /^\s*\|/.test(l));
  return first ? splitRow(first) : [];
}

// Each builder returns { ok, ... } or { ok: false, why }.
function guard(name, fn) {
  try { return fn(); } catch (e) { return { ok: false, why: `${name}: ${e.message}` }; }
}

const today = ymd(parseYmd(arg('date') || process.env.DASH_DATE) || new Date());

// ---- 1. Countdown -----------------------------------------------------------
const TARGET = CONFIG.target || {};
const target = parseYmd(TARGET.date);
const countdown = target ? { days: daysBetween(today, target), weeks: Math.floor(daysBetween(today, target) / 7) } : null;

// ---- 2. Hours vs budget -----------------------------------------------------
const hours = guard('hours', () => {
  const budgetText = read(SRC.budget);
  if (budgetText === null) return { ok: false, why: `${path.basename(SRC.budget)} not found` };
  const budget = {};
  for (const r of tableRows(budgetText.split('\n'))) {
    const track = TRACKS.find((t) => r[0].includes(t));
    const n = parseFloat(r[1]);
    if (track && !isNaN(n)) budget[track] = n;
  }
  const capM = budgetText.match(/Total build hours cap:\s*([\d.]+)/i);
  const cap = capM ? parseFloat(capM[1]) : TRACKS.reduce((a, t) => a + (budget[t] || 0), 0);

  if (!fs.existsSync(SRC.daily)) return { ok: false, why: 'Daily Notes folder not found' };
  const notes = [];
  (function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      const m = ent.name.match(/^(\d{4})-(\d{2})-(\d{2})\.md$/);
      if (ent.isFile() && m) {
        const dt = new Date(+m[1], +m[2] - 1, +m[3]);
        if (dt <= today) notes.push({ dt, p });
      }
    }
  })(SRC.daily);
  notes.sort((a, b) => b.dt - a.dt);
  const recent = notes.slice(0, 14);

  const mon = addDays(today, -((today.getDay() + 6) % 7)); // Monday this week
  const lastMon = addDays(mon, -7);
  const zero = () => Object.fromEntries(TRACKS.map((t) => [t, 0]));
  const week = zero(), last = zero();
  let loggedThis = 0, loggedLast = 0;
  for (const n of recent) {
    const line = (read(n.p) || '').split('\n').find((l) => /^\s*\*\*Hours:\*\*/i.test(l));
    if (!line) continue;
    const bucket = n.dt >= mon ? week : n.dt >= lastMon ? last : null;
    if (!bucket) continue;
    bucket === week ? loggedThis++ : loggedLast++;
    for (const t of TRACKS) {
      const m = line.match(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:\\s*([\\d.]+)', 'i'));
      if (m) bucket[t] += parseFloat(m[1]);
    }
  }
  const sum = (o) => TRACKS.reduce((a, t) => a + o[t], 0);
  return { ok: true, budget, cap, week, total: sum(week), lastTotal: sum(last), loggedThis, loggedLast, mon, notesRead: recent.length };
});

// ---- 3. Today's planned block -----------------------------------------------
const plan = guard('schedule', () => {
  const text = read(SRC.schedule);
  if (text === null) return { ok: false, why: `${path.basename(SRC.schedule)} not found` };

  // Phases table: walk rows in order, rolling the year forward when the month goes backward.
  const titleYear = (text.match(/\((\w+) (\d{4})\s*-/) || [])[2];
  let year = titleYear ? +titleYear : today.getFullYear();
  let prevMonth = -1;
  const phases = [];
  const phaseLines = section(text, /Phases/);
  const phaseCols = phaseLines ? tableHeader(phaseLines).slice(1) : [];
  for (const r of phaseLines ? tableRows(phaseLines) : []) {
    const when = plain(r[0]).replace(/\(.*?\)/g, '').trim();
    const yr = when.match(/\b(\d{4})\b/);
    let m;
    const roll = (mi) => { if (yr) year = +yr[1]; else if (prevMonth >= 0 && mi < prevMonth) year++; prevMonth = mi; return year; };
    let start, end;
    if ((m = when.match(/^([A-Za-z]+)\s+(\d+)\s*-\s*([A-Za-z]+)\s+(\d+)/))) {
      const a = monthIdx(m[1]); start = new Date(roll(a), a, +m[2]);
      const b = monthIdx(m[3]); end = new Date(roll(b), b, +m[4]);
    } else if ((m = when.match(/^([A-Za-z]+)\s+(\d+)\s*-\s*(\d+)/))) {
      const a = monthIdx(m[1]); const y = roll(a); start = new Date(y, a, +m[2]); end = new Date(y, a, +m[3]);
    } else if ((m = when.match(/^([A-Za-z]+)/)) && monthIdx(m[1]) >= 0) {
      const a = monthIdx(m[1]); const y = roll(a); start = new Date(y, a, 1);
      end = /\+/.test(when) ? new Date(9999, 0, 1) : new Date(y, a + 1, 0);
    } else continue;
    phases.push({ name: plain(r[0]), start, end, milestones: phaseCols.map((c, i) => ({ track: c, goal: r[i + 1] || '' })) });
  }
  const phase = phases.find((p) => today >= p.start && today <= p.end) || null;

  // Weekly plan (applies from the schedule's start date).
  const startM = text.match(/from \*\*([A-Za-z]+) (\d+), (\d{4})\*\*/);
  const schedStart = startM ? new Date(+startM[3], monthIdx(startM[1]), +startM[2]) : null;
  const wk = section(text, /Weekly plan/);
  const dayName = DAYS[today.getDay()];
  let morning = null, afternoon = null, offDay = null;
  for (const r of wk ? tableRows(wk) : []) {
    if (r[0] === dayName) { morning = r[1] || null; afternoon = r[2] || null; }
    if (/^Off day/i.test(r[0]) && !offDay) offDay = r[2];
  }
  const active = schedStart ? today >= schedStart : true;
  return { ok: true, phase, active, schedStart, dayName, morning, afternoon, offDay };
});

// ---- 4. Open priorities -----------------------------------------------------
const prios = guard('priorities', () => {
  const text = read(SRC.priorities);
  if (text === null) return { ok: false, why: `${path.basename(SRC.priorities)} not found` };
  const lines = section(text, /Open Tasks/);
  if (!lines) return { ok: false, why: `no "Open Tasks" heading in ${path.basename(SRC.priorities)}` };
  const items = lines.filter((l) => /^\s*- \[ \]/.test(l)).map((l) => {
    let body = l.replace(/^\s*- \[ \]\s*/, '');
    const tag = body.match(/\*\(([^)]+)\)\*\s*$/);
    if (tag) body = body.slice(0, tag.index).trim();
    return { body, tag: tag ? tag[1] : '' };
  });
  return { ok: true, items };
});

// ---- 5. Content posted ------------------------------------------------------
const posted = guard('posted', () => {
  const text = read(SRC.posted);
  if (text === null) return { ok: false, why: `${path.basename(SRC.posted)} not found` };
  const rows = tableRows(text.split('\n')).filter((r) => r.some((c) => c !== ''));
  const lastRow = rows[rows.length - 1];
  return { ok: true, count: rows.length, last: lastRow ? `${lastRow[0]} · ${lastRow[1]}` : null };
});

// ---- Render -----------------------------------------------------------------
const missing = (r) => `<p class="warn">Source not found or unreadable — ${esc(r.why)}</p>`;

function bar(label, actual, budget, cls) {
  const pct = budget > 0 ? Math.min(actual / budget, 1) * 100 : 0;
  const over = budget > 0 && actual > budget;
  return `<div class="bar-row">
    <div class="bar-head"><span>${esc(label)}</span><span class="num${over ? ' over' : ''}">${fmtNum(actual)} / ${fmtNum(budget)} h${over ? ' · over' : ''}</span></div>
    <div class="track" role="img" aria-label="${esc(label)}: ${fmtNum(actual)} of ${fmtNum(budget)} hours"><div class="fill ${cls}" style="width:${pct.toFixed(1)}%"></div></div>
  </div>`;
}

let hoursHtml;
if (!hours.ok) hoursHtml = missing(hours);
else {
  hoursHtml = TRACKS.map((t) => bar(t, hours.week[t], hours.budget[t] || 0, 'em')).join('') +
    `<div class="divider"></div>` + bar('Total build hours', hours.total, hours.cap, 'cy') +
    `<p class="meta">Week of ${fmtDate(hours.mon)} · ${hours.loggedThis} day${hours.loggedThis === 1 ? '' : 's'} logged · last week ${fmtNum(hours.lastTotal)} h (${hours.loggedLast} logged)</p>`;
  if (hours.loggedThis === 0) hoursHtml += `<p class="hint">No <code>**Hours:**</code> line logged in a daily note this week yet.</p>`;
}

let planHtml;
if (!plan.ok) planHtml = missing(plan);
else {
  const p = plan.phase;
  planHtml = `<p class="phase">${p ? esc(p.name) : 'No phase matches today'}</p>`;
  if (!plan.active) {
    planHtml += `<p class="big-line">Weekly plan starts ${esc(fmtDate(plan.schedStart))}</p>`;
  } else {
    planHtml += `<dl class="blocks">
      <dt>Morning</dt><dd>${plan.morning ? md(plan.morning) : '<span class="dim">Nothing scheduled</span>'}</dd>
      <dt>Afternoon</dt><dd>${plan.afternoon ? md(plan.afternoon) : (plan.offDay ? `Optional flex block: ${md(plan.offDay)}` : '<span class="dim">—</span>')}</dd>
    </dl>`;
  }
  if (p && p.milestones.length) planHtml += `<dl class="milestones">${p.milestones.map((m) => `
      <dt>${esc(m.track)}</dt><dd>${md(m.goal)}</dd>`).join('')}
    </dl>`;
}

const priosHtml = !prios.ok ? missing(prios) : prios.items.length === 0 ? '<p class="dim">Queue is empty.</p>' :
  `<ol class="prios">${prios.items.map((i) => `<li><span>${md(i.body)}</span>${i.tag ? `<span class="tag">${esc(i.tag)}</span>` : ''}</li>`).join('')}</ol>`;

const postedHtml = !posted.ok ? missing(posted) :
  `<div class="stat em-t">${posted.count}</div><p class="meta">${posted.count === 0 ? 'Nothing posted yet' : `posted · latest ${esc(posted.last)}`}</p>`;

let countdownHtml;
if (!countdown) countdownHtml = `<p class="warn">Set "target.date" (YYYY-MM-DD) in config.json</p>`;
else if (countdown.days > 0) countdownHtml = `<div class="stat cy-t">${countdown.days}</div><p class="meta">${countdown.weeks} weeks${TARGET.note ? ` · ${esc(TARGET.note)}` : ''}</p>`;
else countdownHtml = `<div class="stat cy-t">${countdown.days === 0 ? 'Today' : 'Passed'}</div><p class="meta">${countdown.days === 0 ? 'The target date is today' : `${-countdown.days} days ago`}</p>`;

const built = new Date();
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(CONFIG.title || 'Jarvis Dashboard')}</title>
<style>
  :root { --bg:#07090c; --panel:#0f141a; --line:#1f2a35; --text:#eef3f7; --dim:#8a9aab; --cy:#22d3ee; --em:#34d399; --warn:#fbbf24; }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--text); font:15px/1.5 "Segoe UI", system-ui, sans-serif; }
  header { display:flex; justify-content:space-between; align-items:baseline; padding:20px 28px 8px; }
  h1 { margin:0; font-size:20px; letter-spacing:.08em; text-transform:uppercase; color:var(--cy); }
  .built { color:var(--dim); font-size:13px; }
  main { display:grid; gap:16px; padding:12px 28px 28px; grid-template-columns:repeat(12, 1fr); }
  .panel { background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:18px 20px; }
  .panel h2 { margin:0 0 12px; font-size:12px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--dim); }
  .c4 { grid-column:span 4; } .c8 { grid-column:span 8; } .c6 { grid-column:span 6; } .c12 { grid-column:span 12; }
  @media (max-width:900px) { .c4,.c6,.c8 { grid-column:span 12; } }
  .stat { font-size:64px; font-weight:700; line-height:1; font-variant-numeric:tabular-nums; }
  .cy-t { color:var(--cy); } .em-t { color:var(--em); }
  .meta { color:var(--dim); font-size:13px; margin:10px 0 0; }
  .hint { color:var(--dim); font-size:13px; margin:6px 0 0; }
  .warn { color:var(--warn); margin:0; }
  .dim { color:var(--dim); }
  code { font-family:Consolas, monospace; font-size:.9em; color:var(--cy); }
  strong { color:#fff; }
  .bar-row { margin-bottom:12px; }
  .bar-head { display:flex; justify-content:space-between; font-size:14px; margin-bottom:5px; }
  .num { font-variant-numeric:tabular-nums; color:var(--dim); }
  .num.over { color:var(--warn); }
  .track { height:12px; background:#1a232d; border-radius:6px; overflow:hidden; }
  .fill { height:100%; border-radius:6px; }
  .fill.em { background:var(--em); } .fill.cy { background:var(--cy); }
  .divider { border-top:1px solid var(--line); margin:14px 0; }
  .phase { margin:0 0 10px; font-size:18px; font-weight:600; color:var(--cy); }
  .big-line { margin:0 0 12px; font-size:15px; }
  dl { display:grid; grid-template-columns:max-content 1fr; gap:6px 16px; margin:0 0 12px; }
  dt { color:var(--dim); font-size:13px; padding-top:1px; }
  dd { margin:0; }
  .milestones { border-top:1px solid var(--line); padding-top:12px; }
  .prios { margin:0; padding-left:22px; }
  .prios li { padding:6px 0; border-bottom:1px solid var(--line); }
  .prios li:last-child { border-bottom:0; }
  .prios li::marker { color:var(--cy); font-variant-numeric:tabular-nums; }
  .tag { display:inline-block; margin-left:8px; padding:0 7px; border:1px solid var(--em); border-radius:9px; color:var(--em); font-size:11px; letter-spacing:.04em; vertical-align:1px; }
</style>
</head>
<body>
<header><h1>${esc(CONFIG.title || 'Jarvis Dashboard').replace(/ Dashboard$/, ' · Dashboard')}</h1><span class="built">${esc(fmtDate(today))} · built ${built.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span></header>
<main>
  <section class="panel c4"><h2>Days until ${esc(TARGET.label || 'target')}</h2>${countdownHtml}</section>
  <section class="panel c8"><h2>Today's planned block · ${esc(plan.ok ? plan.dayName : DAYS[today.getDay()])}</h2>${planHtml}</section>
  <section class="panel c6"><h2>Hours this week vs budget</h2>${hoursHtml}</section>
  <section class="panel c6"><h2>${esc(POSTED_LABEL)}</h2>${postedHtml}</section>
  <section class="panel c12"><h2>Open priorities${prios.ok ? ` · ${prios.items.length}` : ''}</h2>${priosHtml}</section>
</main>
</body>
</html>
`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html, 'utf8');
const problems = [hours, plan, prios, posted].filter((r) => !r.ok).map((r) => r.why);
console.log(`Vault:  ${path.relative(ROOT, VAULT) || '.'}`);
console.log(`Dashboard written: ${path.relative(ROOT, OUT)}`);
if (problems.length) console.log('Panels with problems:\n  ' + problems.join('\n  '));
