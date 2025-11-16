import axios from 'axios';

/**
 * Send an email via API. Requires authentication token.
 * Returns the axios response data or throws the error.
 */
export async function sendEmail(emailData, token) {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
  const url = `${apiBase}/api/send-email`;

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await axios.post(url, emailData, { headers });
  return res.data;
}

/**
 * Get email configuration via API. Requires authentication token.
 * Returns the axios response data or throws the error.
 */
export async function getEmailConfig(token) {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
  const url = `${apiBase}/api/email-config`;

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await axios.get(url, { headers });
  return res.data;
}

const emailApi = { sendEmail, getEmailConfig };

export default emailApi;