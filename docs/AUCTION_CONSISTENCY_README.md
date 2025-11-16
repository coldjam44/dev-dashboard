# Auction Status Consistency System

This system automatically detects and fixes inconsistent auction states, including very old expired auctions that should have been ended long ago.

## What it does

The system handles two types of auction issues:

1. **Inconsistent Auctions**: Auctions that have expired but are still marked as "active"
2. **Old Expired Auctions**: Auctions that expired more than 24 hours ago and are still active

## Components

### 1. AuctionStatusConsistencyService (`src/services/auctionStatusConsistencyService.js`)
- Scans for inconsistent auction states
- Detects very old expired auctions
- Automatically fixes them using the auction ending service

### 2. Admin API Endpoint (`/api/admin/fix-auction-consistency`)
- REST API endpoint for manual or automated consistency checks
- Can be called by cron jobs or administrators

### 3. Cron Job Script (`scripts/fix-auction-consistency.js`)
- Node.js script that calls the admin API
- Designed to be run by cron jobs

### 4. Backend PHP Processor (`motorssooq-backend/htdocs/backend.motorssooq.com/process_expired_auctions.php`)
- Processes expired auctions in the database
- Now includes detection of old auctions (>24 hours expired)

### 5. Combined Cron Script (`motorssooq-backend/scripts/cron-process-auctions.sh`)
- Runs both backend PHP processor and dashboard consistency fixer
- Comprehensive auction maintenance

## Usage

### Manual Testing
```bash
# Test the consistency service (dry run)
cd /home/dev-motorssooq-dashboard
node test-auction-consistency.js

# Run actual fixes
node scripts/fix-auction-consistency.js
```

### API Usage
```javascript
// Dry run
fetch('/api/admin/fix-auction-consistency', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ dryRun: true })
});

// Actual fix
fetch('/api/admin/fix-auction-consistency', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    dryRun: false,
    includeOldAuctions: true,
    oldAuctionThresholdHours: 24
  })
});
```

### Cron Job Setup
Add to crontab to run every 5 minutes:
```bash
*/5 * * * * /home/motorssooq-backend/scripts/cron-process-auctions.sh
```

## Configuration

- `oldAuctionThresholdHours`: Hours after expiration to consider an auction "old" (default: 24)
- `batchSize`: Number of auctions to process per batch (default: 50 for manual, 100 for automated)
- `dryRun`: Test mode without making actual changes

## Logs

All operations are logged to:
- `/home/motorssooq-backend/logs/auction-processor.log`

## Benefits

1. **Automatic Cleanup**: No more stuck auctions
2. **Old Auction Detection**: Handles auctions that expired days/weeks ago
3. **Comprehensive**: Works at both backend and frontend levels
4. **Safe**: Includes dry-run mode for testing
5. **Scalable**: Processes auctions in batches to avoid overload