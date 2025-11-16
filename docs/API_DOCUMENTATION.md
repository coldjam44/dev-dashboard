# Auction API Documentation

This document describes the API endpoints for auction management in the MotorsSooq dashboard.

## Base URL

```
http://localhost:49160/api
```

## Authentication

Most endpoints require JWT authentication via Authorization header:
```
Authorization: Bearer <token>
```

## Endpoints

### Get Active Auctions

**GET** `/auctions/active`

Retrieves a paginated list of all active auctions.

**Query Parameters:**
- `per_page` (optional): Number of auctions per page (default: 10, max: 100)
- `category_id` (optional): Filter by category ID
- `country_id` (optional): Filter by country ID
- `min_price` (optional): Minimum price filter
- `max_price` (optional): Maximum price filter
- `min_kilometer` (optional): Minimum kilometer filter
- `max_kilometer` (optional): Maximum kilometer filter

**Response:**
```json
{
  "data": [
    {
      "auction_id": 78,
      "lot_number": "Lot#199011",
      "title": "Mercedes-Benz E-Class 2022 - Premium Luxury Sedan",
      "main_image": "https://backend.motorssooq.com/ads/1763018478_691586ee577ad_main.jpg",
      "main_image_url": "https://backend.motorssooq.com/ads/1763018478_691586ee577ad_main.jpg",
      "remaining_time": {
        "expired": false,
        "days": 9,
        "hours": 17,
        "minutes": 47,
        "seconds": 42,
        "total_seconds": 841662
      },
      "bids_count": 0,
      "current_price": "1750000.00",
      "starting_price": "1750000.00",
      "location": {
        "country": "الأردن",
        "city": "عمّان"
      },
      "seller": {
        "id": 101,
        "name": "admin almustafa",
        "seller_name": "admin almustafa"
      },
      "status": "active",
      "seller_avatar": "https://backend.motorssooq.com/profile_images/1761077304_profile.webp"
    }
  ],
  "meta": {
    "current_page": 1,
    "last_page": 1,
    "per_page": 10,
    "total": 4
  },
  "links": {
    "first": "https://backend.motorssooq.com/api/auctions/active?page=1",
    "last": "https://backend.motorssooq.com/api/auctions/active?page=1",
    "prev": null,
    "next": null
  }
}
```

**Response Fields:**
- `auction_id`: Unique auction identifier
- `lot_number`: Auction lot number (e.g., "Lot#199011")
- `title`: Auction title/vehicle description
- `main_image`: URL to the main auction image (legacy field)
- `main_image_url`: URL to the main auction image (preferred field)
- `remaining_time`: Time remaining until auction ends
- `bids_count`: Number of bids placed
- `current_price`: Current highest bid amount
- `starting_price`: Auction starting price
- `location`: Location information with country and city
- `seller`: Seller information including ID and name
- `status`: Auction status ("active", "pending", "ended")
- `seller_avatar`: URL to seller's profile image

### Get Auction Details

**GET** `/auctions/[auctionId]`

Retrieves detailed information about a specific auction.

**Response:**
```json
{
  "id": 123,
  "title": "2020 Toyota Camry",
  "status": "active",
  "current_bid": 15000,
  "end_time": "2024-01-15T10:00:00Z",
  "bids": [...],
  "winner": null
}
```

### Place Bid

**POST** `/auctions/[auctionId]/bid`

Places a new bid on an auction.

**Request:**
```json
{
  "amount": 16000
}
```

**Response:**
```json
{
  "success": true,
  "bid": {
    "id": 456,
    "amount": 16000,
    "user_id": 789,
    "created_at": "2024-01-15T09:30:00Z"
  }
}
```

### Manual Close Auction

**PATCH** `/auctions/[auctionId]/close`

Manually closes an active auction. Requires authentication.

**Request:**
```json
{}
```

**Response:**
```json
{
  "success": true,
  "auction": {
    "id": 123,
    "status": "ended",
    "winner": {
      "id": 789,
      "name": "John Doe"
    }
  }
}
```

### Auto-Close Auction

**PATCH** `/auctions/[auctionId]/auto-close`

Automatically closes an auction when timer expires. No authentication required.

**Request:**
```json
{}
```

**Response:**
```json
{
  "success": true,
  "auction": {
    "id": 123,
    "status": "ended",
    "winner": {
      "id": 789,
      "name": "John Doe"
    }
  }
}
```

## Error Responses

All endpoints return errors in the following format:

```json
{
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

### Common Error Codes

- `AUCTION_NOT_FOUND`: Auction doesn't exist
- `AUCTION_ENDED`: Auction is already closed
- `BID_TOO_LOW`: Bid amount is below minimum
- `UNAUTHORIZED`: Authentication required
- `FORBIDDEN`: Insufficient permissions

## Rate Limiting

- Bid endpoints: 10 requests per minute per user
- Auction details: 100 requests per minute per IP

## WebSocket Events

Auctions use Pusher for real-time updates:

### Channels
- `auction.{auctionId}` - Auction-specific events

### Events
- `bid.placed` - New bid placed
- `auction.ended` - Auction closed
- `auction.updated` - Auction details changed

### Event Payload
```json
{
  "auction_id": 123,
  "event": "bid.placed",
  "data": {
    "bid_amount": 16000,
    "bidder_id": 789
  }
}
```