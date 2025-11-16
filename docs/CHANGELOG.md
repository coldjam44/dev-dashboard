# Changelog

All notable changes to the MotorsSooq auction system will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed
- **Auction Listing Display Issues** (November 13, 2025)
  - Fixed "$NaN" display for starting prices in auction cards
  - Added missing location (country/city) information to auction listings
  - Fixed "unknown" status display by including status field in API response
  - **Fixed "Unknown Seller" issue** - Added seller name and ID information to API response
  - **Fixed missing images** - Added `main_image_url` field for frontend compatibility
  - Updated `AuctionController.php` activeAuctions method to include `starting_price`, `location`, `status`, `seller`, and `main_image_url` fields
  - Enhanced database query with proper eager loading for country and city relationships

### Added
- **Documentation**: `AUCTION_LISTING_DISPLAY_FIX.md` - Comprehensive documentation of the auction listing display fixes

### Technical Details
- **API Endpoint**: `/api/auctions/active` now returns complete auction data
- **Database Relationships**: Added eager loading for `ad.country` and `ad.city`
- **Frontend Compatibility**: Existing `AuctionCard.jsx` component now displays all auction information correctly