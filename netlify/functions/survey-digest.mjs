/* Every morning at 8:00 IST: an email with yesterday's new survey responses and the running totals for
   the AI readiness benchmark and the Intelligent CFO Survey. Goes to DIGEST_TO (default amitmehta@symvayaai.com).
   No email is sent before the first response of either survey arrives. */
import { env, sendMail } from './lib/common.mjs';
import { progress } from './lib/progress.mjs';

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const short = (t) => /benchmark report/i.test(t) ? 'Report before publication' : /interview/i.test(t) ? 'Book interview' : /roundtable/i.test(t) ? 'Roundtable invitation' : /quoted/i.test(t) ? 'Quote by name' : t;
const pct = (n, t) => (t ? Math.round((n / t) * 100) : 0);

export function digest(p, team) {
  const R = p.readiness, C = p.cfo, T = p.targets;
  const src = (list) => list.length ? list.map(x => `${x.k} ${x.n}`).join(' · ') : 'none yet';
  const subject = `Survey responses: +${R.fresh} readiness, +${C.fresh} CFO (totals ${R.responses} and ${C.responses})`;
  const td = 'padding:6px 10px;border-bottom:1px solid #D8E0E5;font:14px Arial,sans-serif;vertical-align:top';
  const row = (k, v) => `<tr><td style="${td};color:#586A7B;width:46%">${esc(k)}</td><td style="${td}">${v}</td></tr>`;
  const groups = R.groups.map(g => `${esc(g.label)}: <b>${g.n}</b> <span style="color:#586A7B">(${esc(g.status)})</span>`).join('<br>');
  const html = `<div style="max-width:640px;font:14px Arial,sans-serif;color:#1C2B39">
<p style="font:400 20px Georgia,serif;color:#0F2235;margin:0 0 4px">Survey responses this morning</p>
<p style="color:#586A7B;margin:0 0 14px">New since yesterday 8:00 IST, and totals so far.</p>
<p style="font:400 17px Georgia,serif;color:#0F2235;margin:14px 0 6px">AI readiness benchmark</p>
<table style="border-collapse:collapse;width:100%">
${row('New responses', `<b>${R.fresh}</b>${R.freshOrgs.length ? ' from ' + esc(R.freshOrgs.slice(0, 8).join(', ')) + (R.freshOrgs.length > 8 ? '…' : '') : ''}`)}
${row('Total responses', `<b>${R.responses}</b> of ${T.readiness} (${pct(R.responses, T.readiness)}%)`)}
${row('Organisations', `<b>${R.organisations}</b>; <b>${R.ready}</b> with 3+ leaders (ready for a walkthrough); ${R.twoLeaders} one leader away`)}
${row('Benchmark groups', groups)}
${row('Where responses came from', esc(src(R.bySource)))}
${R.quick ? row('Under 5 minutes', `${R.quick} (check before the benchmark)`) : ''}
</table>
<p style="font:400 17px Georgia,serif;color:#0F2235;margin:18px 0 6px">The Intelligent CFO Survey 2027</p>
<table style="border-collapse:collapse;width:100%">
${row('New responses', `<b>${C.fresh}</b>`)}
${row('Total responses', `<b>${C.responses}</b> of ${T.cfo} (${pct(C.responses, T.cfo)}%)`)}
${row('By country', esc(src(C.byCountry)))}
${row('Where responses came from', esc(src(C.bySource)))}
${row('Asked for follow-up', C.optins.length ? C.optins.map(o => `${esc(short(o.k))}: <b>${o.n}</b>`).join('<br>') : 'none yet')}
</table>
<p style="margin:18px 0 0"><a href="${esc(team)}" style="color:#1E5A82">Open the team page</a> for the details, follow-up contacts and exports.</p>
</div>`;
  const text = `Survey responses this morning\n\nAI readiness: +${R.fresh} new, ${R.responses} of ${T.readiness} in total; ${R.organisations} organisations, ${R.ready} with 3+ leaders.\nSources: ${src(R.bySource)}\n\nCFO survey: +${C.fresh} new, ${C.responses} of ${T.cfo} in total.\nSources: ${src(C.bySource)}\n\nTeam page: ${team}`;
  return { subject, html, text };
}

export default async () => {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const p = await progress(since);
  if (!p.readiness.responses && !p.cfo.responses) return new Response('nothing yet');
  const r = await sendMail(env('DIGEST_TO', 'amitmehta@symvayaai.com'), digest(p, env('SITE_URL', 'https://symvayaai.com') + '/team/'));
  return new Response(r.ok ? 'sent' : r.reason);
};

/* 02:30 UTC = 08:00 IST */
export const config = { schedule: '30 2 * * *' };
