/* Progress of the two January surveys, for the team page and the morning email.
   Readiness responses live in the 'orgs' and 'responses' stores (see submit.mjs);
   CFO survey responses arrive from Tally (see cfo-submit.mjs) and live in 'cfo-responses'. */
import { getStore } from '@netlify/blobs';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env, cleanSource, sourceTag as tag } from './common.mjs';

/* Targets for January. Change them in Netlify (READINESS_TARGET, CFO_TARGET) without a code change. */
export const targets = () => ({ readiness: Number(env('READINESS_TARGET', '300')) || 300, cfo: Number(env('CFO_TARGET', '250')) || 250 });

/* The benchmark's peer groups, as in the team tool (navigator/tool): keep the two in step. */
export const IND_GROUPS = [
  { id: 'bfsi', n: 'BFSI', ind: [1] },
  { id: 'tech', n: 'Technology, telecom, media and services', ind: [5, 10, 14, 15, 16] },
  { id: 'mfg', n: 'Automotive, manufacturing and materials', ind: [0, 4, 12, 13] },
  { id: 'retail', n: 'Consumer, food, logistics and hospitality', ind: [3, 6, 8, 17] },
  { id: 'health', n: 'Healthcare', ind: [9] },
  { id: 'public', n: 'Infrastructure, construction, utilities and education', ind: [2, 7, 11, 18] }
];
export const SIZE_BANDS = [{ id: 'small', n: 'Up to 1,000 employees', s: [0, 1, 2, 3] }, { id: 'mid', n: '1,001–10,000 employees', s: [4, 5] }, { id: 'large', n: 'More than 10,000 employees', s: [6] }];
const groupOf = (i) => (i == null ? null : IND_GROUPS.find(g => g.ind.includes(+i)) || null);
const bandOf = (i) => (i == null ? null : SIZE_BANDS.find(b => b.s.includes(+i)) || null);
/* Publication rules from the benchmark methodology: hidden under 5 organisations, directional from 10, firm from 30 */
export const status = (n) => (n >= 30 ? 'firm' : n >= 10 ? 'directional' : n >= 5 ? 'in tool only' : 'too few');

/* ---------- where a response came from ---------- */
export { cleanSource };
export const sourceName = (s) => (s && s.src) || 'direct';

const day = (t) => String(t || '').slice(0, 10);
const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; return o; };
const sortCounts = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n }));
const mode = (arr) => { const c = {}; arr.forEach(v => { if (v != null && v !== '') inc(c, v); }); const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return top ? top[0] : null; };

/* ---------- readiness: one entry per person, from the 'orgs' store; older entries are filled from their response ---------- */
async function readinessPeople() {
  const orgs = getStore({ name: 'orgs', consistency: 'strong' }), responses = getStore({ name: 'responses', consistency: 'strong' });
  const { blobs } = await orgs.list(); const people = [];
  for (const b of blobs) {
    const o = await orgs.get(b.key, { type: 'json' }); if (!o) continue;
    const name = Object.keys(o.names || {}).sort((x, y) => o.names[y] - o.names[x])[0] || o.domain;
    for (const [person, v] of Object.entries(o.people || {})) {
      let x = v;
      if (!('industry' in x)) { /* entries saved before December 2026 carry only name, role and time */
        const r = await responses.get(`${o.domain}/${person}`, { type: 'json' });
        if (r) x = { ...v, industry: r.respondent.industry, size: r.respondent.size, ownership: r.respondent.ownership, research: !!(r.consent && r.consent.research), source: r.source || null, durationSec: r.durationSec };
      }
      people.push({ domain: o.domain, org: name, person, ...x });
    }
  }
  return people;
}

export function summariseReadiness(people, since) {
  const orgs = {};
  people.forEach(p => { const o = orgs[p.domain] || (orgs[p.domain] = { domain: p.domain, org: p.org, people: [] }); o.people.push(p); });
  const list = Object.values(orgs).map(o => {
    const ind = mode(o.people.map(p => p.industry)), size = mode(o.people.map(p => p.size));
    return { domain: o.domain, org: o.org, leaders: o.people.length, consented: o.people.some(p => p.research), group: groupOf(ind), band: bandOf(size),
      last: o.people.map(p => p.at).sort().pop(), sources: [...new Set(o.people.map(p => sourceName(p.source)))] };
  });
  const bySource = {}, byDay = {};
  people.forEach(p => { inc(bySource, sourceName(p.source)); inc(byDay, day(p.at)); });
  /* benchmark peer groups: organisations whose leaders agreed to research use */
  const bench = list.filter(o => o.consented), groups = [];
  const add = (label, n) => groups.push({ label, n, status: status(n) });
  add('All organisations', bench.length);
  IND_GROUPS.forEach(g => add(g.n, bench.filter(o => o.group && o.group.id === g.id).length));
  SIZE_BANDS.forEach(b => add(b.n, bench.filter(o => o.band && o.band.id === b.id).length));
  const fresh = since ? people.filter(p => String(p.at) >= since) : [];
  return {
    responses: people.length, organisations: list.length, ready: list.filter(o => o.leaders >= 3).length, twoLeaders: list.filter(o => o.leaders === 2).length,
    consentedOrgs: bench.length, quick: people.filter(p => p.durationSec != null && p.durationSec < 300).length,
    bySource: sortCounts(bySource), byDay: Object.entries(byDay).sort(), groups,
    orgs: list.sort((a, b) => b.leaders - a.leaders || String(b.last).localeCompare(String(a.last))),
    fresh: fresh.length, freshOrgs: [...new Set(fresh.map(p => p.org))]
  };
}

/* ---------- CFO survey: Tally webhook payloads, kept as label → answer text ---------- */
const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 500);
export function cfoFromTally(body) {
  if (!body || body.eventType !== 'FORM_RESPONSE' || !body.data || !Array.isArray(body.data.fields)) return null;
  const d = body.data, answers = [], by = {};
  let source = null;
  for (const f of d.fields.slice(0, 400)) {
    if (!f || typeof f !== 'object' || typeof f.value === 'boolean') continue; /* per-option checkbox flags repeat the group's answer */
    const label = s(f.label, 300); let text = '';
    if (f.type === 'HIDDEN_FIELDS') { if (/^(source|utm_source)$/i.test(label)) source = tag(f.value); continue; }
    if (f.type === 'CALCULATED_FIELDS') continue;
    if (Array.isArray(f.value) && f.type === 'MATRIX') continue;
    if (Array.isArray(f.value)) { const opts = Array.isArray(f.options) ? f.options : []; text = f.value.map(id => s((opts.find(o => o && o.id === id) || {}).text || id, 200)).join('; '); }
    else if (f.value && typeof f.value === 'object') { /* matrix: row → columns */
      const rows = f.rows || [], cols = f.columns || [];
      text = Object.entries(f.value).map(([r, c]) => `${s((rows.find(x => x.id === r) || {}).text || r, 120)}: ${(Array.isArray(c) ? c : [c]).map(id => s((cols.find(x => x.id === id) || {}).text || id, 60)).join(', ')}`).join('; ');
    } else text = s(f.value, 2000);
    if (!label) continue;
    answers.push({ q: label, a: text });
    by[label.replace(/^([A-H]\d+)\..*$/, '$1')] = text;
  }
  const pick = (re) => { const k = Object.keys(by).find(x => re.test(x)); return k ? by[k] : ''; };
  return {
    id: s(d.submissionId || d.responseId, 60), at: s(d.createdAt || body.createdAt, 40) || new Date().toISOString(), source: source || 'direct',
    role: by.A1 || '', country: by.A2 || '', revenue: by.A3 || '', industry: by.A4 || '', ownership: by.A5 || '', stage: by.A6 || '',
    optins: (pick(/^Would you like any of these/i) || '').split('; ').filter(Boolean),
    contact: { name: pick(/^Your name$/i), email: pick(/^Work email$/i).toLowerCase(), company: pick(/^Company$/i) },
    answers
  };
}

/* Tally signs the JSON body with HMAC-SHA256 and the webhook's signing secret, base64 encoded.
   Check the raw body and Tally's documented re-serialised form, in constant time. */
export function tallySigned(raw, header, secret) {
  if (!secret || !header) return false;
  const want = Buffer.from(String(header));
  const ok = (text) => { const got = Buffer.from(createHmac('sha256', secret).update(text).digest('base64')); return got.length === want.length && timingSafeEqual(got, want); };
  if (ok(raw)) return true;
  try { return ok(JSON.stringify(JSON.parse(raw))); } catch (e) { return false; }
}

export async function cfoList() {
  const store = getStore({ name: 'cfo-responses', consistency: 'strong' });
  const { blobs } = await store.list(); const out = [];
  for (const b of blobs) { const r = await store.get(b.key, { type: 'json' }); if (r) out.push(r); }
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

export function summariseCfo(list, since) {
  const c = { country: {}, role: {}, revenue: {}, industry: {}, source: {}, day: {}, optins: {} };
  list.forEach(r => { inc(c.country, r.country || 'Not given'); inc(c.role, r.role || 'Not given'); inc(c.revenue, r.revenue || 'Not given'); inc(c.industry, r.industry || 'Not given');
    inc(c.source, r.source || 'direct'); inc(c.day, day(r.at)); r.optins.forEach(o => inc(c.optins, o)); });
  const fresh = since ? list.filter(r => String(r.at) >= since) : [];
  return {
    responses: list.length, byCountry: sortCounts(c.country), byRole: sortCounts(c.role), byRevenue: sortCounts(c.revenue), byIndustry: sortCounts(c.industry),
    bySource: sortCounts(c.source), byDay: Object.entries(c.day).sort(), optins: sortCounts(c.optins),
    followUp: list.filter(r => r.optins.length && (r.contact.email || r.contact.name)).map(r => ({ id: r.id, at: r.at, ...r.contact, optins: r.optins, role: r.role, country: r.country })),
    fresh: fresh.length
  };
}

export async function progress(since) {
  const [people, cfo] = await Promise.all([readinessPeople(), cfoList()]);
  return { at: new Date().toISOString(), targets: targets(), readiness: summariseReadiness(people, since), cfo: summariseCfo(cfo, since) };
}
