# Automatic Auction Ending on Page Load

This feature automatically checks and ends expired auctions when users open auction detail pages.

## How it works

1. **Page Load Check**: When a user opens an auction page (e.g., `/en/dashboard/auction/65`), the system automatically checks if the auction has expired.

2. **Automatic Ending**: If the auction is found to be expired but still active, it gets ended automatically using the auction ending service.

3. **Real-time Updates**: The page updates immediately to show the winner and ended status.

4. **User Experience**: Users see a loading message "Ending expired auction automatically..." during the process.

## Technical Implementation

### Files Modified:
- `src/components/auctions/AuctionDetailsPage.jsx` - Added automatic ending logic

### Key Features:
- **Non-blocking**: The page still loads even if auto-ending fails
- **User-friendly**: Shows appropriate loading messages
- **Logged**: All actions are logged for debugging
- **Safe**: Only ends auctions that truly need ending

### Code Flow:
1. User opens auction page
2. Page loads auction data from API
3. `checkAndEndExpiredAuction()` function runs
4. If auction needs ending, calls `auctionEndingService.endAuction()`
5. Updates page data with winner information
6. Refreshes data from server to ensure accuracy

## Benefits

- **Immediate Updates**: Expired auctions show correct status instantly
- **Better UX**: Users see current auction state without manual refresh
- **Data Consistency**: Prevents showing outdated auction information
- **Automatic Cleanup**: Helps maintain database consistency

## Example Usage

When visiting: `https://dev.motorssooq.com/en/dashboard/auction/65`

If auction 65 has expired but shows as active, it will:
1. Show "Ending expired auction automatically..." message
2. End the auction in the background
3. Display the winner and updated status
4. Update all related UI components

## Error Handling

- If auto-ending fails, the page still loads normally
- Errors are logged but don't break the user experience
- Fallback to manual ending via admin buttons if needed

## Configuration

The system uses the existing auction ending services and doesn't require additional configuration. It respects all existing permissions and business logic.