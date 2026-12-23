/* POST /api/cfo/submit: receives each completed Intelligent CFO Survey response from Tally's webhook
   and files it in the 'cfo-responses' store, so the team page shows both surveys together.
   Only requests signed with TALLY_SIGNING_SECRET (the webhook's signing secret, set in Tally and in Netlify) are kept. */
import { getStore } from '@netlify/blobs';
import { json, env } from './lib/common.mjs';
import { cfoFromTally, tallySigned } from './lib/progress.mjs';

const MAX_BODY = 256 * 1024;

export default async (req) => {
  const secret = env('TALLY_SIGNING_SECRET');
  /* GET says only whether the secret is set, never its value, so the set-up can be checked from a browser */
  if (req.method === 'GET') return json(200, { ready: !!secret });
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });
  if (!secret) return json(503, { error: 'Not set up: add TALLY_SIGNING_SECRET in Netlify.' });
  const raw = await req.text(); if (raw.length > MAX_BODY) return json(413, { error: 'Too large.' });
  if (!tallySigned(raw, req.headers.get('tally-signature'), secret)) return json(401, { error: 'Signature does not match.' });
  let body; try { body = JSON.parse(raw); } catch (e) { return json(400, { error: 'Not JSON.' }); }
  const want = env('CFO_FORM_ID', 'OQ5KX8');
  if (body && body.data && body.data.formId && body.data.formId !== want) return json(200, { ok: true, ignored: 'another form' });
  const r = cfoFromTally(body);
  if (!r || !r.id) return json(200, { ok: true, ignored: 'not a form response' });
  /* Tally retries on failure: keying by submission id makes a retry replace, not duplicate */
  await getStore({ name: 'cfo-responses', consistency: 'strong' }).setJSON(r.id.replace(/[^A-Za-z0-9_-]/g, ''), r);
  return json(200, { ok: true });
};

export const config = { path: '/api/cfo/submit' };
