/* POST /api/spend/submit: receive one AI Spend Planner plan, recompute it with the same engine the page uses
   (ai-spend-planner/spend-engine.js), store it, email the respondent a copy if they asked, and tell the
   SymVaya team a plan arrived. */
import { getStore } from '@netlify/blobs';
import { json, sha, env, workDomain, sendMail } from './lib/common.mjs';
import { plan, fmt, CASES, SIZES, SECTORS, SUITES, DATA, PRIOS, VSETS, VALL, PRICES_AS_OF } from '../../ai-spend-planner/spend-engine.js';

const MAX_BODY = 40 * 1024, PER_IP_HOUR = 30, MAILS_PER_DAY = 3;
const ROLES = ['CFO or finance leader', 'CIO, CTO or technology leader', 'Chief AI, data or digital officer', 'CEO, founder or business head', 'Procurement or vendor management', 'Consultant or adviser', 'Other'];
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const noLinks = (t) => String(t || '').replace(/(https?:\/\/|www\.)\S*/gi, '').replace(/\b[\w-]+(\.[\w-]+)+\/\S*/g, '').trim();
const str = (v, n) => noLinks(String(v == null ? '' : v)).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const oneOf = (v, list, d) => (list.includes(v) ? v : d);

async function bump(store, key, max) { const n = (await store.get(key, { type: 'json' })) || 0; if (n >= max) return false; await store.setJSON(key, n + 1); return true; }

/* keep only known fields, in range */
function clean(r) {
  if (!r || typeof r !== 'object') return null;
  const i = r.input || {}, R = r.respondent || {};
  const cases = {};
  for (const id of Object.keys(CASES)) {
    const a = (i.cases || {})[id] || {};
    cases[id] = { on: a.on === true, off: a.off === true, prio: oneOf(a.prio, PRIOS.map(x => x[0]), 'bal'), vol: num(a.vol, 1, 1e9, 1), data: oneOf(a.data, DATA.map(d => d[0]), 'internal'), start: Math.round(num(a.start, 1, 12, 1)) };
  }
  const input = { org: str(i.org, 120), size: oneOf(i.size, SIZES.map(s => s.id), 'ent'), sector: oneOf(i.sector, SECTORS.map(s => s[0]), 'other'),
    suite: oneOf(i.suite, SUITES.map(s => s[0]), 'none'), maxV: [0, 1, 2].includes(Number(i.maxV)) ? Number(i.maxV) : 2, speed: oneOf(i.speed, ['fast', 'typical', 'slow'], 'typical'), season: Math.round(num(i.season, 10, 90, 50)), cur: i.cur === 'USD' ? 'USD' : 'INR', cases,
    vset: oneOf(i.vset, [...VSETS.map(s => s.k), 'custom'], 'big'), vendors: Array.isArray(i.vendors) ? i.vendors.filter(v => VALL.includes(v)) : [],
    india: i.india === true, phase: i.phase !== false, cont: num(i.cont, 0, 100, 15) };
  const role = Math.round(num(R.role, 0, ROLES.length - 1, ROLES.length - 1));
  return { id: str(r.id, 40), v: 1, submittedAt: new Date().toISOString(), durationSec: num(r.durationSec, 0, 86400, 0), source: str(r.source, 60),
    respondent: { name: str(R.name, 120), email: String(R.email || '').trim().toLowerCase().slice(0, 160), role, roleName: ROLES[role] },
    consent: { contact: !!(r.consent && r.consent.contact === true) }, input };
}

export function resultEmail(p, P) {
  const f = fmt(P), name = noLinks(p.respondent.name), org = noLinks(p.input.org);
  const td = 'padding:7px 8px;border-bottom:1px solid #D8DEE8;vertical-align:top;font-size:14px;';
  const site = env('SITE_URL', 'https://symvayaai.com'), contact = env('DATA_CONTACT', 'amitmehta@symvayaai.com');
  const tile = (l, v) => `<td style="padding:10px 12px;border:1px solid #D8DEE8;border-radius:6px;width:50%"><div style="font-size:12px;color:#556275">${esc(l)}</div><div style="font-family:Georgia,serif;font-size:22px;color:#0E1A2C">${esc(v)}</div></td>`;
  const rows = P.rows.map(r => `<tr><td style="${td}"><b>${esc(r.name)}</b><br><span style="color:#556275;font-size:12.5px">${esc(r.vendor)}: ${esc(r.label)}</span></td><td style="${td}text-align:right;white-space:nowrap;font-weight:bold">${esc(f.short(r.year))}</td></tr>`).join('');
  const sav = P.savings.slice(0, 3).map(s => `<li style="margin:4px 0;font-size:14px"><b>${esc(f.short(s.amount))} a year:</b> ${esc(s.title.toLowerCase())}. ${esc(s.text)}</li>`).join('');
  const flagged = P.rows.filter(r => r.flags.length).map(r => `${esc(r.name)}: ${esc(r.flags.map(x => x[0]).join(', '))}`).join('<br>');
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#F3F5F9;font-family:Arial,Helvetica,sans-serif;color:#18212F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#fff;border-radius:8px;overflow:hidden">
<tr><td style="background:#0E1A2C;padding:22px 26px"><div style="color:#C99632;font-weight:bold;font-size:13px">SymVaya AI · AI Spend Planner</div><div style="color:#fff;font-family:Georgia,serif;font-size:24px;margin-top:6px">${esc(org)}</div><div style="color:#A3B0C4;font-size:13px;margin-top:4px">${esc(name)}</div></td></tr>
<tr><td style="padding:22px 26px">
<p style="font-size:15px;line-height:1.55;margin:0 0 14px">Your year-one AI budget request is <b>${esc(f.short(P.ask))}</b>: the expected cost of ${esc(f.short(P.year))} for ${P.rows.length} use case${P.rows.length === 1 ? '' : 's'}, plus a ${P.cont}% safety margin.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="6"><tr>${tile('Spending ceiling', f.short(P.high))}${tile('A year, once fully live', f.short(P.run))}</tr></table>
<h2 style="font-family:Georgia,serif;font-weight:normal;font-size:19px;color:#0E1A2C;margin:20px 0 6px">Vendor and plan for each use case</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="${td}color:#556275">Use case and recommendation</td><td style="${td}color:#556275;text-align:right">Year one</td></tr>${rows}</table>
${sav ? `<h2 style="font-family:Georgia,serif;font-weight:normal;font-size:19px;color:#0E1A2C;margin:20px 0 6px">Ways to lower it</h2><ul style="padding-left:18px;margin:0">${sav}</ul>` : ''}
${flagged ? `<h2 style="font-family:Georgia,serif;font-weight:normal;font-size:19px;color:#0E1A2C;margin:20px 0 6px">Compliance checks before launch</h2><p style="font-size:14px;line-height:1.6;margin:0">${flagged}</p>` : ''}
<div style="border:2px solid #C99632;border-radius:8px;padding:16px 18px;margin:22px 0 0"><p style="font-family:Georgia,serif;font-size:18px;color:#0E1A2C;margin:0 0 6px">Your full report</p><p style="font-size:14px;line-height:1.5;margin:0 0 12px">Spending limits per user, month-by-month spend, risks and an approval memo are in the full report. Open the planner in the same browser to see it again and download it as a PDF.</p><a href="${esc(site)}/ai-spend-planner/plan.html" style="background:#C99632;color:#0E1A2C;font-weight:bold;text-decoration:none;padding:11px 18px;border-radius:6px;display:inline-block">Open the planner</a></div>
<p style="font-size:12px;line-height:1.5;color:#556275;margin:18px 0 0">A planning estimate from list prices as of ${esc(PRICES_AS_OF)}, not a quote. You received this because you asked for a copy of your plan. To see, correct or delete your data, write to ${esc(contact)}.</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `AI Spend Planner: ${org}\n\nYear-one budget request: ${f.short(P.ask)} (expected ${f.short(P.year)} plus ${P.cont}% margin). Spending ceiling: ${f.short(P.high)}. Once fully live: ${f.short(P.run)} a year.\n\n`
    + P.rows.map(r => `${r.name}: ${f.short(r.year)}, ${r.vendor}: ${r.label}`).join('\n') + `\n\nFull report: ${site}/ai-spend-planner/plan.html`;
  return { subject: `Your AI budget plan: ${org}`.slice(0, 140), html, text };
}

export default async (req, context) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });
  const raw = await req.text(); if (raw.length > MAX_BODY) return json(413, { error: 'Plan too large.' });
  let body; try { body = JSON.parse(raw); } catch (e) { return json(400, { error: 'Not a valid plan.' }); }
  if (body && body.website) return json(200, { ok: true, emailed: false }); // spam trap: humans never fill this field

  const p = clean(body && body.response);
  if (!p || !p.id || !p.respondent.name || !p.input.org) return json(400, { error: 'Not a valid plan.' });
  if (!Object.values(p.input.cases).some(a => a.on && !a.off)) return json(400, { error: 'Pick at least one use case.' });
  const domain = workDomain(p.respondent.email);
  if (!domain) return json(400, { error: 'Please use your work email, not a personal one.' });

  const limits = getStore({ name: 'spend-limits', consistency: 'strong' });
  const hour = new Date().toISOString().slice(0, 13), day = hour.slice(0, 10);
  if (!(await bump(limits, `ip/${sha((context && context.ip) || 'unknown').slice(0, 16)}/${hour}`, PER_IP_HOUR))) return json(429, { error: 'Too many plans from this connection. Please try again later.' });

  const P = plan(p.input), f = fmt(P);
  p.result = { ask: P.ask, year: P.year, high: P.high, run: P.run, cur: P.cur, rows: P.rows.map(r => ({ id: r.id, vendor: r.vendor, label: r.label, year: r.year, flags: r.flags.map(x => x[0]) })), savings: P.savings.map(s => ({ title: s.title, amount: s.amount })) };

  /* one record per person per organisation: a resubmission replaces the earlier one */
  const person = sha(p.respondent.email).slice(0, 24);
  await getStore({ name: 'spend-responses', consistency: 'strong' }).setJSON(`${domain}/${person}`, p);

  let emailed = false, emailNote = '';
  if (body.emailCopy === true) {
    if (await bump(limits, `mail/${person}/${day}`, MAILS_PER_DAY)) { const m = await sendMail(p.respondent.email, resultEmail(p, P)); emailed = m.ok; if (!m.ok) emailNote = m.reason; }
    else emailNote = 'daily email limit reached';
  }

  const notify = env('SPEND_NOTIFY_TO') || env('NOTIFY_TO');
  if (notify) {
    const R = p.respondent, org = noLinks(p.input.org);
    const lines = [`${noLinks(R.name)}, ${R.roleName}, from ${org} (${domain}) built an AI budget with the AI Spend Planner.`,
      `Budget request: ${f.short(P.ask)} (expected ${f.short(P.year)}; ceiling ${f.short(P.high)}). Size: ${p.input.size}. Sector: ${p.input.sector}. Vendors: ${P.allowed.join(', ')}.`,
      `Use cases: ${P.rows.map(r => `${r.name} (${f.short(r.year)}, ${r.vendor})`).join('; ')}.`,
      P.savings.length ? `Largest saving: ${P.savings[0].title} (${f.short(P.savings[0].amount)} a year).` : '',
      `Open to contact: ${p.consent.contact ? 'YES, at ' + R.email : 'no'}. Copy of plan: ${body.emailCopy !== true ? 'not requested' : emailed ? 'sent' : 'not sent (' + (emailNote || 'unknown') + ')'}.`].filter(Boolean);
    try { await sendMail(notify, { subject: `AI budget plan: ${org} (${f.short(P.ask)})${p.consent.contact ? ' (open to contact)' : ''}`.slice(0, 140),
      html: lines.map(l => `<p style="font:14px Arial,sans-serif;margin:0 0 8px">${esc(l)}</p>`).join(''), text: lines.join('\n') }); } catch (err) { /* stored already; a missed notification is not an error */ }
  }
  return json(200, { ok: true, emailed, emailNote });
};

export const config = { path: '/api/spend/submit' };
