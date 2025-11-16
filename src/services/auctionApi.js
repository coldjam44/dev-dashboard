import axios from 'axios';

/**
 * Close an auction via API. Requires authentication token.
 * Returns the axios response data or throws the error.
 */
export async function closeAuction(auctionId, token) {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
  const url = `${apiBase}/api/auctions/${auctionId}/close`;

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await axios.patch(url, {}, { headers });
  return res.data;
}

/**
 * Automatically close an auction via API (no authentication required).
 * This is for system-level automatic ending when timers expire.
 */
export async function autoCloseAuction(auctionId) {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
  const url = `${apiBase}/api/auctions/${auctionId}/auto-close`;

  const headers = { 'Content-Type': 'application/json' };

  try {
    const res = await axios.patch(url, {}, { headers });
    return res.data;
  } catch (error) {
    // If auto-close endpoint doesn't exist, fall back to regular close without auth
    // This handles cases where backend doesn't have separate auto-close endpoint
    console.warn('Auto-close endpoint not available, falling back to regular close');
    return await closeAuction(auctionId, null);
  }
}

const auctionApi = { closeAuction, autoCloseAuction };

export default auctionApi;
