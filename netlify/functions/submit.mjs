/* POST /api/submit: receive one questionnaire response, file it under the company email domain,
   and email the respondent a copy of their own answers if they asked for one. */
import { getStore } from '@netlify/blobs';
import { json, sha, env, cleanResponse, workDomain, summaryEmail, sendMail } from './lib/common.mjs';

const MAX_BODY = 200 * 1024, PER_IP_HOUR = 30, MAILS_PER_DAY = 3;

async function bump(store, key, max) { const n = (await store.get(key, { type: 'json' })) || 0; if (n >= max) return false; await store.setJSON(key, n + 1); return true; }

export default async (req, context) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });
  const raw = await req.text(); if (raw.length > MAX_BODY) return json(413, { error: 'Response too large.' });
  let body; try { body = JSON.parse(raw); } catch (e) { return json(400, { error: 'Not a valid response.' }); }
  if (body && body.website) return json(200, { ok: true, emailed: false }); // spam trap: humans never fill this field

  const p = cleanResponse(body && body.response);
  if (!p || !p.respondent.name) return json(400, { error: 'Not a valid response.' });
  const domain = workDomain(p.respondent.email);
  if (!domain) return json(400, { error: 'Please use your work email, not a personal one.' });

  const limits = getStore({ name: 'limits', consistency: 'strong' });
  const hour = new Date().toISOString().slice(0, 13), day = hour.slice(0, 10);
  const ipKey = `ip/${sha((context && context.ip) || 'unknown').slice(0, 16)}/${hour}`;
  if (!(await bump(limits, ipKey, PER_IP_HOUR))) return json(429, { error: 'Too many responses from this connection. Please try again later.' });

  /* one record per person per organisation: a resubmission replaces the earlier one */
  const person = sha(p.respondent.email).slice(0, 24), key = `${domain}/${person}`;
  const responses = getStore({ name: 'responses', consistency: 'strong' });
  await responses.setJSON(key, p);

  const orgs = getStore({ name: 'orgs', consistency: 'strong' });
  const o = (await orgs.get(domain, { type: 'json' })) || { domain, names: {}, people: {}, created: p.submittedAt };
  o.people[person] = { name: p.respondent.name, role: p.respondent.roleName, seniority: p.respondent.seniorityName, at: p.submittedAt,
    /* what the progress panel and morning email need, so they never have to open every response */
    industry: p.respondent.industry, size: p.respondent.size, ownership: p.respondent.ownership, research: p.consent.research, source: p.source, durationSec: p.durationSec };
  const org = p.respondent.org || domain; o.names[org] = (o.names[org] || 0) + 1; o.updated = p.submittedAt;
  await orgs.setJSON(domain, o);

  let emailed = false, emailNote = '';
  if (body.emailCopy === true) {
    if (await bump(limits, `mail/${person}/${day}`, MAILS_PER_DAY)) {
      const r = await sendMail(p.respondent.email, summaryEmail(p)); emailed = r.ok; if (!r.ok) emailNote = r.reason;
    } else emailNote = 'daily email limit reached';
  }
  /* tell the team a response arrived: who and which organisation, never the answers */
  const notify = env('NOTIFY_TO');
  if (notify) {
    const usual = Object.keys(o.names).sort((x, y) => o.names[y] - o.names[x])[0] || org;
    const n = Object.keys(o.people).length, team = new URL('/team/', req.url).href, e = (t) => String(t || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const who = `${p.respondent.name}${p.respondent.roleName ? ', ' + p.respondent.roleName : ''}${p.respondent.seniorityName ? ' (' + p.respondent.seniorityName + ')' : ''}`;
    const copy = body.emailCopy !== true ? 'not requested' : emailed ? 'sent' : `not sent (${emailNote || 'unknown reason'})`;
    try { await sendMail(notify, { subject: `New readiness response: ${usual} (${n} so far)`,
      html: `<p style="font:14px Arial,sans-serif">${e(who)} from <b>${e(usual)}</b> (${e(domain)}) has completed the AI readiness assessment. ${n} response${n === 1 ? '' : 's'} from this organisation so far.</p><p style="font:14px Arial,sans-serif"><a href="${e(team)}">Open the team page</a> to see responses and build the report.</p><p style="font:13px Arial,sans-serif;color:#5E6E7D">Copy of answers to the respondent: ${e(copy)}.</p>`,
      text: `${who} from ${usual} (${domain}) has completed the AI readiness assessment. ${n} response${n === 1 ? '' : 's'} from this organisation so far.\nTeam page: ${team}\nCopy of answers to the respondent: ${copy}.` }); } catch (err) { /* the response is stored; a missed notification is not an error */ }
  }
  return json(200, { ok: true, emailed, emailNote });
};

export const config = { path: '/api/submit' };
