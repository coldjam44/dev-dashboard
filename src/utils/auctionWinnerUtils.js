// Utility functions for auction winner data handling

/**
 * Extract status value from auction object (handles both string and object formats)
 * @param {Object} auction - Auction object
 * @returns {string} Status string
 */
export function extractAuctionStatus(auction) {
  if (!auction) return 'unknown';

  if (typeof auction.status === 'object') {
    return auction.status?.auction_status || 'unknown';
  }

  return auction.status || auction.auction_status || 'unknown';
}

/**
 * Extract winner information from auction data
 * @param {Object} auction - Auction object
 * @returns {Object|null} Winner data or null
 */
export function extractWinnerData(auction) {
  if (!auction) return null;

  // Check various possible locations for winner data
  let winner = null;

  // Direct winner object
  if (auction.winner) {
    winner = auction.winner;
  }
  // Nested in auction_info
  else if (auction.auction_info?.winner) {
    winner = auction.auction_info.winner;
  }
  // Nested in page_data
  else if (auction.page_data?.auction_info?.winner) {
    winner = auction.page_data.auction_info.winner;
  }
  // Check for winner_user_id and try to find user data
  else if (auction.winner_user_id) {
    // If we have winner_user_id but no winner object, we can't extract full data
    // This would need to be handled by fetching user data separately
    return {
      id: auction.winner_user_id,
      name: 'Winner', // Placeholder until user data is fetched
      username: null,
      email: null,
      profile_image: null
    };
  }

  if (!winner) return null;

  // Handle different winner data structures
  let winnerData = {};

  // If winner is a user object with standard fields
  if (typeof winner === 'object') {
    winnerData = {
      id: winner.id || winner.user_id,
      name: winner.name || winner.username ||
            (winner.first_name ? `${winner.first_name} ${winner.last_name || ''}`.trim() : null) ||
            winner.username ||
            'Unknown Winner',
      username: winner.username,
      email: winner.email,
      profile_image: winner.profile_image || winner.avatar || winner.profile_picture
    };
  }
  // If winner is just an ID string/number
  else if (typeof winner === 'string' || typeof winner === 'number') {
    winnerData = {
      id: winner,
      name: 'Winner',
      username: null,
      email: null,
      profile_image: null
    };
  }

  return winnerData;
}

// If explicit winner object wasn't found above, try inferring from bids
export function getWinner(auction) {
  const explicit = extractWinnerData(auction);
  if (explicit) return explicit;
  return inferWinnerFromHistory(auction);
}

// If no explicit winner object is present, try to infer winner from bidding history
export function inferWinnerFromHistory(auction) {
  if (!auction) return null;

  const history = auction.bidding_history || auction.page_data?.bidding_history || auction.bids || null;
  if (!history || !Array.isArray(history) || history.length === 0) return null;

  // Prefer bids marked as highest, otherwise use the latest/first entry
  const top = history.find(b => b.is_highest) || history[0];
  if (!top) return null;

  return {
    id: top.user_id || top.user || top.bidder_id || top.bidder || null,
    name: top.user_name || top.name || (top.first_name ? `${top.first_name} ${top.last_name || ''}`.trim() : null) || 'Winner',
    username: top.username || null,
    email: top.email || null,
    profile_image: top.profile_image || top.avatar || null
  };
}

/**
 * Extract high bid amount from auction data
 * @param {Object} auction - Auction object
 * @returns {number} High bid amount
 */
export function extractHighBid(auction, biddingHistory = null) {
  if (!auction) return 0;

  // Check various possible locations for bid amount
  let bid = auction.current_price ||
         auction.current_highest_bid ||
         auction.highest_bid ||
         auction.final_price ||
         auction.winning_bid ||
         auction.auction_info?.current_price ||
         auction.auction_info?.highest_bid ||
         auction.page_data?.auction_info?.current_price ||
         auction.page_data?.auction_info?.highest_bid ||
         auction.starting_price ||
         0;

  // Parse to number if it's a string
  if (typeof bid === 'string') {
    bid = parseFloat(bid) || 0;
  }

  // If bid is still 0 and auction is ended, check bidding history for highest bid
  const history = biddingHistory || auction.bidding_history;
  if (bid === 0 && isAuctionEnded(auction) && history && Array.isArray(history)) {
    const highestBid = history.reduce((max, bid) => {
      const amount = bid.amount || bid.bid_amount || bid.price || 0;
      const numAmount = typeof amount === 'string' ? parseFloat(amount) || 0 : amount;
      return Math.max(max, numAmount);
    }, 0);
    if (highestBid > 0) {
      bid = highestBid;
    }
  }

  return bid;
}

/**
 * Check if auction is ended
 * @param {Object} auction - Auction object
 * @returns {boolean} True if auction is ended
 */
export function isAuctionEnded(auction) {
  if (!auction) return false;

  const status = extractAuctionStatus(auction);

  return status === 'ended' ||
         status === 'closed' ||
         status === 'finished' ||
         status === 'completed';
}

/**
 * Format price for display
 * @param {number} price - Price to format
 * @param {string|Object} currencyOrAuction - Currency symbol or auction object
 * @returns {string} Formatted price
 */
export function formatPrice(price, currencyOrAuction = '$') {
  if (typeof price !== 'number' || isNaN(price)) return `${typeof currencyOrAuction === 'object' ? getAuctionCurrency(currencyOrAuction) : currencyOrAuction}0`;

  const currency = typeof currencyOrAuction === 'object' ? getAuctionCurrency(currencyOrAuction) : currencyOrAuction;

  return `${currency}${new Intl.NumberFormat("en-US").format(price)}`;
}

/**
 * Get auction status display text
 * @param {Object} auction - Auction object
 * @returns {string} Status text
 */
export function getAuctionStatusText(auction) {
  if (!auction) return 'Unknown';

  const status = extractAuctionStatus(auction);

  switch (status) {
    case 'active':
      return 'Active';
    case 'pending':
      return 'Pending';
    case 'ended':
    case 'closed':
    case 'finished':
    case 'completed':
      return 'Ended';
    default:
      return status || 'Unknown';
  }
}

/**
 * Get auction currency from auction object
 * @param {Object} auction - Auction object
 * @returns {string} Currency symbol (default: '$')
 */
export function getAuctionCurrency(auction) {
  if (!auction) return '$';

  // Priority 1: Direct currency field from API
  if (auction.currency) {
    return auction.currency;
  }

  // Priority 2: Currency from auction info
  if (auction.auction_info?.currency) {
    return auction.auction_info.currency;
  }

  // Priority 3: Currency from page data
  if (auction.page_data?.auction_info?.currency) {
    return auction.page_data.auction_info.currency;
  }

  // Priority 4: Currency from ad/country data (if available)
  if (auction.ad?.country?.currency_ar) {
    return auction.ad.country.currency_ar;
  }

  // Priority 5: Currency from location data
  if (auction.location?.country?.currency_ar) {
    return auction.location.country.currency_ar;
  }

  // Fallback to default
  return '$';
}