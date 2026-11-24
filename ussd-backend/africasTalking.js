/**
 * Africa's Talking SMS API client (supports both Sandbox and Production automatically).
 * Uses Node 18+ built-in fetch — zero extra dependencies required.
 */

async function sendAfricasTalkingSms({ to, message, from }) {
  const apiKey = process.env.AFRICASTALKING_API_KEY?.trim();
  const username = (process.env.AFRICASTALKING_USERNAME || 'sandbox').trim();

  if (!apiKey) {
    return { sent: false, error: 'AFRICASTALKING_API_KEY is not set in .env' };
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
      return { sent: false, status: res.status, error: data };
    }
    return { sent: true, status: res.status, data };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : String(err) };
  }
}

module.exports = { sendAfricasTalkingSms };
