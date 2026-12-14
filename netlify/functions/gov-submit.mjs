/* POST /api/governance/submit: receive one AI Governance Gap Assessment, store it with its scored result,
   email the respondent a copy if they asked, and tell the SymVaya team a response arrived.
   The scoring comes from the same file the page uses (ai-governance/gov-engine.js), so the stored result,
   the email and the on-screen report always agree. */
import { getStore } from '@netlify/blobs';
import { json, sha, env, workDomain, sendMail } from './lib/common.mjs';
import { clean, assess, missing, LEVELS, INDICATIVE } from '../../ai-governance/gov-engine.js';
import { links, siteOf, ids } from './lib/gov.mjs';

const MAX_BODY = 100 * 1024, PER_IP_HOUR = 30, MAILS_PER_DAY = 3;
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* names and organisations are typed by the respondent: strip anything link-like before they go into an email */
const noLinks = (t) => String(t || '').replace(/(https?:\/\/|www\.)\S*/gi, '').replace(/\b[\w-]+(\.[\w-]+)+\/\S*/g, '').trim();

async function bump(store, key, max) { const n = (await store.get(key, { type: 'json' })) || 0; if (n >= max) return false; await store.setJSON(key, n + 1); return true; }

export function resultEmail(p, r, L) {
  const name = noLinks(p.respondent.name), org = noLinks(p.ctx.org), td = 'padding:7px 8px;border-bottom:1px solid #D8DEE8;vertical-align:top;font-size:14px;';
  const col = { priority: '#B8402F', gap: '#A86F08', meets: '#2D7A50', unknown: '#8592A3' }, word = { priority: 'Well below', gap: 'Below', meets: 'Meets', unknown: 'Not rated' };
  const headline = noLinks(r.headline);
  const rows = r.areas.map(a => `<tr><td style="${td}">${esc(a.name)}</td><td style="${td}text-align:center">${a.score == null ? '—' : a.score.toFixed(1)}</td><td style="${td}text-align:center">${a.target}</td><td style="${td}color:${col[a.status]};font-weight:bold">${word[a.status]}</td></tr>`).join('');
  const gaps = r.gaps.slice(0, 3).map((g, i) => `<tr><td style="${td}width:24px;font-weight:bold;color:#C99632">${i + 1}</td><td style="${td}"><b>${esc(g.question)}</b><br>Your answer: ${esc(g.answer)}<br>Expected: ${esc(g.good)}<br><span style="color:#556275">How to close it: ${esc(g.capability)}.</span></td></tr>`).join('');
  const regRows = r.regs.map(g => `<tr><td style="${td}">${esc(g.name)}<br><span style="color:#556275;font-size:12.5px">${esc(g.country)} · ${esc(g.status)}${g.daysLeft != null ? ' · starts in ' + g.daysLeft + ' days' : ''}</span></td><td style="${td}text-align:right;font-weight:bold;white-space:nowrap">${g.inPlace} of ${g.total}</td></tr>`).join('');
  const fw = r.frameworks.map(f => `<p style="font-size:14px;margin:8px 0 0"><b>${esc(f.short)}:</b> ${f.inPlace} of ${f.total} practices in place${f.most ? `; most work in ${esc(f.most)}` : ''}. ${f.groups.map(g => esc(g.name) + ' ' + g.inPlace + '/' + g.total).join(' · ')}</p>`).join('');
  const laws = (regRows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="${td}color:#556275">Rule</td><td style="${td}color:#556275;text-align:right">Practices in place</td></tr>${regRows}</table>` : '<p style="font-size:14px">No AI-specific rule in this version applies to the countries and uses selected.</p>')
    + `<h2 style="font-family:Georgia,serif;font-weight:normal;font-size:19px;color:#0E1A2C;margin:20px 0 6px">Against the main frameworks</h2>${fw}`
    + `<p style="font-size:12.5px;line-height:1.5;color:#7a5a12;background:#F6ECD6;padding:10px 12px;border-radius:6px;margin:12px 0 0">${esc(INDICATIVE)}</p>`;
  const site = env('SITE_URL', 'https://symvayaai.com'), contact = env('DATA_CONTACT', 'amitmehta@symvayaai.com');
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#F3F5F9;font-family:Arial,Helvetica,sans-serif;color:#18212F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#fff;border-radius:8px;overflow:hidden">
<tr><td style="background:#0E1A2C;padding:22px 26px"><div style="color:#C99632;font-weight:bold;font-size:13px">SymVaya AI · AI Governance Gap Assessment</div><div style="color:#fff;font-family:Georgia,serif;font-size:24px;margin-top:6px">${esc(org)}</div><div style="color:#A3B0C4;font-size:13px;margin-top:4px">${esc(name)}</div></td></tr>
<tr><td style="padding:22px 26px">
<p style="font-size:15px;line-height:1.55;margin:0 0 10px">${esc(headline)}</p>${r.insight ? `<p style="font-size:14px;line-height:1.55;margin:0 0 14px">${esc(r.insight)}</p>` : ''}
<p style="font-size:14px;margin:0 0 4px"><b>Regulatory exposure:</b> ${esc(r.exposure)} · <b>Overall:</b> ${r.overall == null ? 'not rated' : r.overall.toFixed(1) + ' of 4 (' + esc(r.overallName) + ')'}</p>
<h2 style="font-family:Georgia,serif;font-weight:normal;font-size:19px;color:#0E1A2C;margin:20px 0 6px">By area</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="${td}color:#556275">Area</td><td style="${td}color:#556275;text-align:center">Yours</td><td style="${td}color:#556275;text-align:center">Expected</td><td style="${td}color:#556275">Status</td></tr>${rows}</table>
<p style="font-size:12px;color:#556275;margin:6px 0 0">Scale: ${LEVELS.map((l, i) => (i + 1) + ' ' + l.toLowerCase()).join(', ')}.</p>
${gaps ? `<h2 style="font-family:Georgia,serif;font-weight:normal;font-size:19px;color:#0E1A2C;margin:20px 0 6px">Your largest gaps</h2><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${gaps}</table>` : ''}
<h2 style="font-family:Georgia,serif;font-weight:normal;font-size:19px;color:#0E1A2C;margin:20px 0 6px">Readiness by regulation</h2>${laws}
<div style="border:2px solid #C99632;border-radius:8px;padding:16px 18px;margin:22px 0 0"><p style="font-family:Georgia,serif;font-size:18px;color:#0E1A2C;margin:0 0 6px">Get your detailed report</p><p style="font-size:14px;line-height:1.5;margin:0 0 12px">Which practices fall short for each regulation, the provision behind each one, your full list of gaps and a PDF to share. Our team reviews it and emails it within two working days.</p><a href="${esc(L ? L.request : site + '/contact.html?interest=governance')}" style="background:#C99632;color:#0E1A2C;font-weight:bold;text-decoration:none;padding:11px 18px;border-radius:6px;display:inline-block">Request my detailed report</a></div>
<p style="font-size:12px;line-height:1.5;color:#556275;margin:18px 0 0">You received this because you asked for a copy of your results. To see, correct or delete your data, write to ${esc(contact)}.</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `AI Governance Gap Assessment: ${org}\n\n${headline}\n\nRegulatory exposure: ${r.exposure}\n\n` + r.areas.map(a => `${a.name}: ${a.score == null ? '—' : a.score.toFixed(1)} (expected ${a.target}) ${word[a.status]}`).join('\n')
    + (r.gaps.length ? '\n\nLargest gaps:\n' + r.gaps.slice(0, 3).map((g, i) => `${i + 1}. ${g.question} Your answer: ${g.answer}. Expected: ${g.good}.`).join('\n') : '')
    + (r.regs.length ? '\n\nReadiness by regulation (indicative):\n' + r.regs.map(g => `${g.name}: ${g.inPlace} of ${g.total} practices in place`).join('\n') : '') + '\n\n' + r.frameworks.map(f => `${f.short}: ${f.inPlace} of ${f.total} in place${f.most ? ', most work in ' + f.most : ''}`).join('\n') + `\n\n${INDICATIVE}` + `\n\nRequest your detailed report: ${L ? L.request : site + '/contact.html?interest=governance'}\nTo see, correct or delete your data, write to ${contact}.`;
  return { subject: `Your AI governance results: ${org}`.slice(0, 140), html, text };
}

export default async (req, context) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });
  const raw = await req.text(); if (raw.length > MAX_BODY) return json(413, { error: 'Response too large.' });
  let body; try { body = JSON.parse(raw); } catch (e) { return json(400, { error: 'Not a valid response.' }); }
  if (body && body.website) return json(200, { ok: true, emailed: false }); // spam trap: humans never fill this field

  const p = clean(body && body.response);
  if (!p || !p.respondent.name || !p.ctx.org || !p.ctx.countries.length) return json(400, { error: 'Not a valid response.' });
  if (missing(p.answers).length) return json(400, { error: 'Some questions are unanswered.' });
  const domain = workDomain(p.respondent.email);
  if (!domain) return json(400, { error: 'Please use your work email, not a personal one.' });

  const limits = getStore({ name: 'gov-limits', consistency: 'strong' });
  const hour = new Date().toISOString().slice(0, 13), day = hour.slice(0, 10);
  if (!(await bump(limits, `ip/${sha((context && context.ip) || 'unknown').slice(0, 16)}/${hour}`, PER_IP_HOUR))) return json(429, { error: 'Too many responses from this connection. Please try again later.' });

  const r = assess(p.answers, p.ctx);
  p.result = { exposure: r.exposure, overall: r.overall, regs: r.regs.map(g => ({ id: g.id, pct: g.pct, inPlace: g.inPlace, total: g.total })), frameworks: r.frameworks.map(f => ({ id: f.id, pct: f.pct, most: f.most })), areas: r.areas.map(a => ({ id: a.id, score: a.score, target: a.target, status: a.status, dk: a.dk })),
    gaps: r.gaps.map(g => g.id), laws: r.byCountry.flatMap(k => k.laws.map(l => l.id)), counts: r.counts };

  /* one record per person per organisation: a resubmission replaces the earlier one */
  const person = sha(p.respondent.email).slice(0, 24);
  await getStore({ name: 'gov-responses', consistency: 'strong' }).setJSON(`${domain}/${person}`, p);
  await ids().setJSON(p.id, { key: `${domain}/${person}` });
  const L = links(siteOf(req), p.id);

  let emailed = false, emailNote = '';
  if (body.emailCopy === true) {
    if (await bump(limits, `mail/${person}/${day}`, MAILS_PER_DAY)) { const m = await sendMail(p.respondent.email, resultEmail(p, r, L)); emailed = m.ok; if (!m.ok) emailNote = m.reason; }
    else emailNote = 'daily email limit reached';
  }

  /* tell the team: who, which organisation and the headline numbers */
  const notify = env('GOV_NOTIFY_TO') || env('NOTIFY_TO');
  if (notify) {
    const R = p.respondent, who = `${noLinks(R.name)}${R.roleName ? ', ' + R.roleName : ''}`, org = noLinks(p.ctx.org);
    const short = r.areas.filter(a => a.status !== 'meets').map(a => a.short).join(', ') || 'none';
    const lines = [`${who} from ${org} (${domain}) completed the AI governance gap assessment.`,
      `Exposure: ${r.exposure}. Overall: ${r.overall == null ? 'not rated' : r.overall.toFixed(1) + ' of 4'}. Areas below expected: ${short}.`,
      `Countries: ${p.ctx.countries.join(', ')}. Size: ${R.sizeName || 'not given'}.`,
      r.insight || 'No regulation-level gaps flagged.',
      L ? `Review link (private; forward only after review): ${L.review}` : '',
      `Open to contact: ${p.consent.contact ? 'YES, at ' + R.email : 'no'}. Copy of results: ${body.emailCopy !== true ? 'not requested' : emailed ? 'sent' : 'not sent (' + (emailNote || 'unknown') + ')'}.`];
    try { await sendMail(notify, { subject: `Governance assessment: ${org}${p.consent.contact ? ' (open to contact)' : ''}`.slice(0, 140),
      html: lines.filter(Boolean).map(l => `<p style="font:14px Arial,sans-serif;margin:0 0 8px">${esc(l).replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')}</p>`).join(''), text: lines.filter(Boolean).join('\n') }); } catch (err) { /* stored already; a missed notification is not an error */ }
  }
  return json(200, { ok: true, emailed, emailNote });
};

export const config = { path: '/api/governance/submit' };
