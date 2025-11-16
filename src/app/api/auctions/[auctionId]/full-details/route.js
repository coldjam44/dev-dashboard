export async function GET(req, { params }) {
  const resolvedParams = await params;
  const { auctionId } = resolvedParams;
  try {
    const base = (process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || 'https://motors.azsystems.tech').replace(/\/+$/,'');
    // If the base already contains the /api segment at the end, don't duplicate it.
    const url = base.match(/\/api$/)
      ? `${base}/auctions/${auctionId}/full-details`
      : `${base}/api/auctions/${auctionId}/full-details`;

    const headers = {};
    // forward Authorization header from incoming request if present
    const auth = req.headers.get('authorization');
    if (auth) headers['authorization'] = auth;
    headers['accept'] = 'application/json';

    const res = await fetch(url, { method: 'GET', headers });
    const text = await res.text();

    const contentType = res.headers.get('content-type') || 'application/json';

    return new Response(text, {
      status: res.status,
      headers: { 'content-type': contentType },
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, message: err.message }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
}
