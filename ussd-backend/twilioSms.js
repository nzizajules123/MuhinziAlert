/**
 * Twilio SMS REST API client (zero extra npm dependencies — uses Node 18+ fetch).
 *
 * Configure on Railway with:
 *   TWILIO_ACCOUNT_SID          = ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
 *   TWILIO_AUTH_TOKEN           = your Twilio Auth Token
 *   TWILIO_FROM_NUMBER          = +1xxxxxxxxxx  (or use TWILIO_MESSAGING_SERVICE_SID)
 *   TWILIO_MESSAGING_SERVICE_SID = MGxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx (optional)
 */

function isTwilioConfigured() {
  const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  const from = (process.env.TWILIO_FROM_NUMBER || '').trim();
  const mgSid = (process.env.TWILIO_MESSAGING_SERVICE_SID || '').trim();
  return Boolean(sid && token && (from || mgSid));
}

async function sendTwilioSms({ to, message, from }) {
  const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  const defaultFrom = (process.env.TWILIO_FROM_NUMBER || '').trim();
  const mgSid = (process.env.TWILIO_MESSAGING_SERVICE_SID || '').trim();

  if (!sid || !token || (!from && !defaultFrom && !mgSid)) {
    return { sent: false, provider: 'twilio', error: 'Twilio env vars are not set' };
  }

  const recipients = (Array.isArray(to) ? to : String(to || '').split(','))
    .map((p) => String(p || '').trim())
    .filter(Boolean);

  if (!recipients.length) {
    return { sent: false, provider: 'twilio', error: 'no recipient phone number' };
  }

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
  const auth = Buffer.from(`${sid}:${token}`).toString('base64');

  const results = [];
  let anySent = false;

  for (const recipient of recipients) {
    const form = new URLSearchParams({
      To: recipient,
      Body: String(message || '').slice(0, 1600),
    });
    if (from || defaultFrom) {
      form.append('From', from || defaultFrom);
    } else {
      form.append('MessagingServiceSid', mgSid);
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: form.toString(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        anySent = true;
        results.push({ to: recipient, sent: true, sid: data.sid, status: data.status });
      } else {
        results.push({ to: recipient, sent: false, status: res.status, error: data.message || data });
      }
    } catch (err) {
      results.push({
        to: recipient,
        sent: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const firstError = results.find((r) => !r.sent)?.error;
  return {
    sent: anySent,
    provider: 'twilio',
    results,
    ...(firstError ? { error: firstError } : {}),
  };
}

module.exports = { isTwilioConfigured, sendTwilioSms };
