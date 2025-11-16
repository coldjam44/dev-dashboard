import fs from 'fs/promises';
import path from 'path';

// Absolute path for the temporary client logs file
const LOG_DIR = '/home/dev-motorssooq-dashboard/logs';
const LOG_FILE = path.join(LOG_DIR, 'temproy-loggings.log');

async function ensureDir() {
  try {
    await fs.mkdir(LOG_DIR, { recursive: true });
  } catch (e) {
    // ignore
  }
}

export async function GET() {
  try {
    await ensureDir();
    const data = await fs.readFile(LOG_FILE, { encoding: 'utf8' }).catch(() => '');
    return new Response(data, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  } catch (err) {
    return new Response(String(err), { status: 500 });
  }
}

// Append logs. Accepts plain text or JSON body.
export async function POST(req) {
  try {
    await ensureDir();
    const contentType = req.headers.get('content-type') || '';
    let body;
    if (contentType.includes('application/json')) {
      const json = await req.json();
      body = typeof json === 'string' ? json : JSON.stringify(json);
    } else {
      body = await req.text();
    }
    const line = (new Date().toISOString()) + ' ' + body + '\n';
    await fs.appendFile(LOG_FILE, line, { encoding: 'utf8' });
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

// Clear the file (truncate). We use DELETE to clear on page refresh.
export async function DELETE() {
  try {
    await ensureDir();
    await fs.writeFile(LOG_FILE, '', { encoding: 'utf8' });
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
