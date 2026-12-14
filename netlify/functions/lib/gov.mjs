/* Signed links for the AI Governance Gap Assessment: a private link to one detailed report, and a
   one-click "request my detailed report" link for the respondent's email. Signed with GOV_LINK_SECRET,
   or TEAM_TOKEN when that is not set. Without either, no links are made. */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { env, sendMail } from './common.mjs';

const secret = () => env('GOV_LINK_SECRET') || env('TEAM_TOKEN');
export const signId = (id) => { const s = secret(); return s && s.length >= 16 ? createHmac('sha256', s).update('gov:' + id).digest('hex').slice(0, 32) : ''; };
export const verifyId = (id, k) => { const want = signId(id), got = String(k || ''); return !!want && got.length === want.length && timingSafeEqual(Buffer.from(want), Buffer.from(got)); };
export const siteOf = (req) => env('SITE_URL') || new URL(req.url).origin;
export function links(site, id) {
  const k = signId(id); if (!k) return null;
  return { review: `${site}/ai-governance/assessment.html?report=${encodeURIComponent(id)}&k=${k}`, request: `${site}/api/governance/request?id=${encodeURIComponent(id)}&k=${k}` };
}
export const responses = () => getStore({ name: 'gov-responses', consistency: 'strong' });
export const ids = () => getStore({ name: 'gov-ids', consistency: 'strong' });
export async function byId(id) {
  const ref = await ids().get(String(id || ''), { type: 'json' }); if (!ref || !ref.key) return null;
  const p = await responses().get(ref.key, { type: 'json' }); return p && p.id === id ? { key: ref.key, p } : null;
}
export const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const noLinks = (t) => String(t || '').replace(/(https?:\/\/|www\.)\S*/gi, '').replace(/\b[\w-]+(\.[\w-]+)+\/\S*/g, '').trim();
export { sendMail, env };
