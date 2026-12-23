'use strict';

const roles = new Set(['student', 'internal', 'external']);
const emailPattern = /^[^\s@<>]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;

module.exports = async function register(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }

  if (req.headers['sec-fetch-site'] === 'cross-site' ||
      !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
    return res.status(415).json({ ok: false });
  }

  const { email: rawEmail, role } = req.body || {};
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (email.length > 254 || !emailPattern.test(email) || !roles.has(role)) {
    return res.status(400).json({ ok: false });
  }

  const scriptUrl = process.env.REGISTRATION_SCRIPT_URL;
  const secret = process.env.REGISTRATION_SECRET;
  if (!secret || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(scriptUrl || '')) {
    return res.status(503).json({ ok: false });
  }

  try {
    const upstream = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, email, role }),
      signal: AbortSignal.timeout(18000)
    });
    if (!upstream.ok || (await upstream.json()).ok !== true) {
      return res.status(502).json({ ok: false });
    }
    return res.status(200).json({ ok: true });
  } catch (_) {
    return res.status(502).json({ ok: false });
  }
};
