/* GET /api/governance/report?id=…&k=…: one stored response, for the detailed report page.
   Only a correctly signed link opens it. The respondent's email address is left out. */
import { json } from './lib/common.mjs';
import { verifyId, byId } from './lib/gov.mjs';

export default async (req) => {
  if (req.method !== 'GET') return json(405, { error: 'Use GET.' });
  const u = new URL(req.url), id = u.searchParams.get('id') || '', k = u.searchParams.get('k') || '';
  if (!verifyId(id, k)) return json(403, { error: 'link not valid' });
  const found = await byId(id); if (!found) return json(404, { error: 'report not found' });
  const p = found.p;
  return json(200, { response: { id: p.id, v: p.v, submittedAt: p.submittedAt, ctx: p.ctx, answers: p.answers,
    respondent: { name: p.respondent.name, org: p.respondent.org, roleName: p.respondent.roleName, sizeName: p.respondent.sizeName } } }, { 'X-Robots-Tag': 'noindex' });
};

export const config = { path: '/api/governance/report' };
