/* The respondent asks for the detailed report: POST from the results page (id + the same work email),
   or GET from the signed link in their results email. Records the request once and tells the team,
   with the private review link. */
import { json } from './lib/common.mjs';
import { verifyId, byId, links, siteOf, responses, esc, noLinks, sendMail, env } from './lib/gov.mjs';
import { assess } from '../../ai-governance/gov-engine.js';

async function record(found, call, via, req) {
  const p = found.p;
  if (p.request) return { ok: true, already: true };
  p.request = { at: new Date().toISOString(), call: !!call, via };
  await responses().setJSON(found.key, p);
  const notify = env('GOV_NOTIFY_TO') || env('NOTIFY_TO');
  if (notify) {
    const r = assess(p.answers, p.ctx), L = links(siteOf(req), p.id), org = noLinks(p.ctx.org), R = p.respondent;
    const lines = [`${noLinks(R.name)}${R.roleName ? ', ' + R.roleName : ''} from ${org} has asked for the detailed report${call ? ' and WOULD LIKE A CALL' : ''}.`,
      `Email: ${R.email}. Exposure: ${r.exposure}. Overall: ${r.overall == null ? 'not rated' : r.overall.toFixed(1) + ' of 4'}.`,
      r.insight || '',
      L ? `Review the detailed report, then forward this link to them: ${L.review}` : 'Set GOV_LINK_SECRET (or TEAM_TOKEN) in Netlify to get review links.',
      'Promised to them: within two working days.'].filter(Boolean);
    try { await sendMail(notify, { subject: `Detailed report requested: ${org}${call ? ' (call wanted)' : ''}`.slice(0, 140),
      html: lines.map(l => `<p style="font:14px Arial,sans-serif;margin:0 0 8px">${esc(l).replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')}</p>`).join(''), text: lines.join('\n') }); } catch (e) { /* recorded already */ }
  }
  return { ok: true };
}

export default async (req) => {
  if (req.method === 'GET') {
    const u = new URL(req.url), id = u.searchParams.get('id') || '', k = u.searchParams.get('k') || '';
    if (!verifyId(id, k)) return new Response('This link is not valid. Please write to amitmehta@symvayaai.com.', { status: 403 });
    const found = await byId(id); if (!found) return new Response('We could not find your results. Please write to amitmehta@symvayaai.com.', { status: 404 });
    await record(found, false, 'email', req);
    return new Response(null, { status: 302, headers: { Location: '/ai-governance/requested.html' } });
  }
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });
  let b; try { b = JSON.parse((await req.text()).slice(0, 4000)); } catch (e) { return json(400, { error: 'not a valid request' }); }
  const found = await byId(b && b.id);
  if (!found || String(b.email || '').trim().toLowerCase() !== found.p.respondent.email) return json(404, { error: 'results not found; please submit them again' });
  const out = await record(found, b.call === true, 'page', req);
  return json(200, out);
};

export const config = { path: '/api/governance/request' };
