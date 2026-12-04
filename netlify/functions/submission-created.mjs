/* Runs on every Netlify Forms submission. For the Nifty 50 AI Read sign-up form it emails the
   details to SymVaya (amitmehta@symvayaai.com, or N50_NOTIFY_TO if set), using the site's existing
   Resend key. Other forms are ignored. A failed email never blocks the submission: Netlify has
   already stored it under Forms in the dashboard. */
import { env } from './lib/common.mjs';

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const handler = async (event) => {
  let payload;
  try { payload = JSON.parse(event.body || '{}').payload || {}; } catch (e) { return { statusCode: 200, body: 'ignored' }; }
  if (payload.form_name !== 'nifty50-ai-read') return { statusCode: 200, body: 'ignored' };

  const key = env('RESEND_API_KEY');
  if (!key) return { statusCode: 200, body: 'email not set up' };
  const d = payload.data || {};
  const to = env('N50_NOTIFY_TO', 'amitmehta@symvayaai.com');
  /* keep the verified sending address, but show it as the SymVaya website */
  const mailFrom = env('MAIL_FROM', 'onboarding@resend.dev');
  const address = (mailFrom.match(/<([^>]+)>/) || [null, mailFrom])[1].trim();
  const rows = [
    ['Name', d.name], ['Work email', d.email], ['Company', d.company], ['Role', d.role],
    ['Wants the tracker', d.tracker === 'Yes' ? 'Yes' : 'No'], ['Consent', d.consent === 'Yes' ? 'Yes' : 'No'],
    ['Came from', d.source || 'direct'], ['Submitted', payload.created_at],
  ];
  const subject = `Nifty 50 AI Read sign-up: ${d.name || 'someone'}${d.company ? ', ' + d.company : ''}${d.tracker === 'Yes' ? ' (wants the tracker)' : ''}`;
  const html = `<p style="font:14px Arial,sans-serif">A new sign-up for the Nifty 50 AI Read.</p><table style="font:14px Arial,sans-serif;border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#5E6E7D">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join('')}</table>`;
  const text = `A new sign-up for the Nifty 50 AI Read.\n\n${rows.map(([k, v]) => `${k}: ${v == null ? '' : v}`).join('\n')}`;

  try {
    const res = await fetch(env('MAIL_API_URL', 'https://api.resend.com/emails'), {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `SymVaya AI website <${address}>`, to: [to], subject, html, text, ...(d.email ? { reply_to: d.email } : {}) }),
    });
    return { statusCode: 200, body: res.ok ? 'sent' : `email service ${res.status}` };
  } catch (e) {
    return { statusCode: 200, body: 'email failed' };
  }
};
