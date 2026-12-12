/**
 * Unified SMS sender for MuhinziAlert:
 *   - Uses Twilio when TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + (TWILIO_FROM_NUMBER or
 *     TWILIO_MESSAGING_SERVICE_SID) are configured (delivers real cellular SMS to MTN/Airtel
 *     phones even without internet).
 *   - Falls back to Africa's Talking (Production or Sandbox) automatically.
 *   - Override with SMS_PROVIDER=twilio | africastalking | auto (default: auto).
 *
 * Uses Node 18+ built-in fetch — zero extra dependencies required.
 */
const { isTwilioConfigured, sendTwilioSms } = require('./twilioSms');

function getActiveSmsProvider() {
  const pref = (process.env.SMS_PROVIDER || 'auto').trim().toLowerCase();
  if (pref === 'twilio') return isTwilioConfigured() ? 'twilio' : 'none';
  if (pref === 'africastalking') {
    if (!process.env.AFRICASTALKING_API_KEY?.trim()) return 'none';
    const u = (process.env.AFRICASTALKING_USERNAME || 'sandbox').trim().toLowerCase();
    return u === 'sandbox' ? 'africastalking-sandbox' : 'africastalking';
  }
  if (isTwilioConfigured()) return 'twilio';
  if (process.env.AFRICASTALKING_API_KEY?.trim()) {
    const u = (process.env.AFRICASTALKING_USERNAME || 'sandbox').trim().toLowerCase();
    return u === 'sandbox' ? 'africastalking-sandbox' : 'africastalking';
  }
  return 'none';
}

async function sendViaAfricasTalking({ to, message, from }) {
  const apiKey = process.env.AFRICASTALKING_API_KEY?.trim();
  const username = (process.env.AFRICASTALKING_USERNAME || 'sandbox').trim();

  if (!apiKey) {
    return { sent: false, provider: 'africastalking', error: 'AFRICASTALKING_API_KEY is not set in .env' };
  }

  const isSandbox = username.toLowerCase() === 'sandbox';
  const endpoint = isSandbox
    ? 'https://api.sandbox.africastalking.com/version1/messaging'
    : 'https://api.africastalking.com/version1/messaging';

  const recipients = Array.isArray(to) ? to.join(',') : String(to || '');
  const form = new URLSearchParams({
    username,
    to: recipients,
    message,
  });
  if (from) {
    form.append('from', from);
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        apiKey,
      },
      body: form.toString(),
    });

    const text = await res.text();
    let data = text;
    try {
      data = JSON.parse(text);
    } catch {
      // keep raw text
    }

    if (!res.ok) {
      return { sent: false, provider: 'africastalking', status: res.status, error: data };
    }
    return { sent: true, provider: 'africastalking', status: res.status, data };
  } catch (err) {
    return { sent: false, provider: 'africastalking', error: err instanceof Error ? err.message : String(err) };
  }
}

async function sendAfricasTalkingSms({ to, message, from }) {
  const pref = (process.env.SMS_PROVIDER || 'auto').trim().toLowerCase();

  if (pref === 'twilio' || (pref !== 'africastalking' && isTwilioConfigured())) {
    const twilioRes = await sendTwilioSms({ to, message, from });
    if (twilioRes.sent || pref === 'twilio') return twilioRes;
    console.warn('[SMS] Twilio failed, falling back to Africa\'s Talking:', twilioRes.error);
  }

  return sendViaAfricasTalking({ to, message, from });
}

module.exports = { sendAfricasTalkingSms, sendSms: sendAfricasTalkingSms, getActiveSmsProvider };
