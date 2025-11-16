# Notification System Documentation

## Overview
The Notification System handles real-time and persistent notifications for users across the MotorsSooq platform. It supports various notification types including auction events, admin alerts, and user interactions.

## Architecture

### Frontend Components
- **Notification Page**: `/dashboard/notifications` - Main interface for viewing notifications
- **Notification API Routes**: `/api/notifications/` - Frontend API endpoints
- **Real-time Updates**: WebSocket/Socket.io integration for live notifications
- **Notification Components**: UI components for displaying notifications

### Backend Components
- **NotificationController**: Handles CRUD operations for notifications
- **Notification Model**: Database model with relationships
- **NotificationService**: Business logic for sending notifications
- **Database Tables**: `notifications` table with proper indexing

## Key Files

### Frontend Files
```
src/
├── app/[locale]/dashboard/notifications/
│   ├── page.js                    # Main notifications page
│   ├── deleted/page.js           # Deleted notifications page
│   └── components/
│       ├── NotificationList.js   # List component
│       ├── NotificationItem.js   # Individual notification item
│       └── NotificationFilters.js # Filter controls
├── api/notifications/
│   ├── route.js                  # Main notifications API
│   ├── [id]/route.js            # Individual notification API
│   └── mark-read/route.js       # Mark as read API
└── services/
    ├── notificationService.js   # Frontend notification service
    └── auctionEndingService.js  # Auction ending notifications (recently updated)
```

### Backend Files
```
app/
├── Http/Controllers/Api/
│   ├── NotificationController.php    # Main notification controller
│   └── AuctionController.php         # Auction notifications (recently updated)
├── Models/
│   └── Notification.php             # Notification model
├── Services/
│   └── NotificationService.php      # Notification business logic
└── Events/
    └── NotificationSent.php         # Notification events
```

## Notification Types

### Auction Notifications
- `auction_ended`: Sent to bidders when auction closes
- `auction_won`: Sent to auction winner
- `auction_ended_admin`: Sent to admins when auction closes
- `auction_status`: Status updates for auction creators
- `new_auction`: New auction notifications for followers

### Admin Notifications
- `admin_new_ad`: New ad pending review
- `admin_new_auction`: New auction pending activation
- `auction_review`: Auction pending review
- `ad_review`: Ad pending review

### User Notifications
- `new_ad`: New ad from followed users
- `followed_user_ad_approved`: Followed user's ad approved
- `new_auction`: New auction from followed users

## Recent Changes (November 2025)

### Auction Notification Fix
**Problem**: Manual auction closing wasn't sending notifications because frontend tried to send them using `ADMIN_TOKEN` which isn't exposed to client-side.

**Solution**:
1. **Backend**: Added `sendAuctionEndNotifications()` method to `AuctionController::closeAuction()`
2. **Frontend**: Removed notification sending logic from `auctionEndingService.js`
3. **Result**: Both manual and automatic auction closures now send notifications consistently

**Files Modified**:
- `AuctionController.php`: Added notification method
- `auctionEndingService.js`: Removed notification calls

## API Endpoints

### Frontend API Routes
```
GET    /api/notifications              # Get user's notifications
POST   /api/notifications/send         # Send notification (admin only)
PATCH  /api/notifications/[id]/read    # Mark as read
DELETE /api/notifications/[id]         # Delete notification
GET    /api/notifications/deleted      # Get deleted notifications
POST   /api/notifications/[id]/restore # Restore deleted notification
```

### Backend API Routes
```
GET    /api/notifications              # Get notifications with filters
POST   /api/notifications              # Create notification
GET    /api/notifications/{id}         # Get specific notification
PUT    /api/notifications/{id}         # Update notification
DELETE /api/notifications/{id}         # Delete notification
POST   /api/notifications/send         # Send notification to user
GET    /api/admins                     # Get admin users for notifications
```

## Database Schema

### notifications table
```sql
CREATE TABLE notifications (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    from_user_id BIGINT UNSIGNED NULL,
    ad_id BIGINT UNSIGNED NULL,
    type VARCHAR(255) NOT NULL,
    message_ar TEXT NOT NULL,
    message_en TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (ad_id) REFERENCES ads(id) ON DELETE CASCADE,

    INDEX idx_user_read (user_id, is_read),
    INDEX idx_type (type),
    INDEX idx_created_at (created_at)
);
```

## Notification Flow

### Auction Ending Notifications
1. **Manual Close**: User clicks "End Auction" button
2. **Automatic Close**: Cron job runs `process_expired_auctions.php`
3. **Backend Processing**: `AuctionController::closeAuction()` calls `sendAuctionEndNotifications()`
4. **Notification Creation**: Creates notifications for bidders, winner, admins
5. **Real-time Updates**: WebSocket broadcasts to connected clients
6. **UI Updates**: Frontend receives updates and refreshes notification counts

### General Notification Creation
1. **Trigger Event**: Something happens (ad approved, auction ended, etc.)
2. **Service Call**: `NotificationService::send()` or direct model creation
3. **Database**: Notification stored with proper relationships
4. **Broadcast**: Real-time notification sent to user
5. **UI Update**: User's notification badge/count updates

## When to Update Code

### Adding New Notification Types
1. **Define Type**: Add to notification types list above
2. **Update Constants**: Add to any enum/constants files
3. **Backend Logic**: Update relevant controller/service
4. **Frontend Handling**: Update UI components for display
5. **Translation**: Add message templates in both languages

### Modifying Notification Logic
1. **Business Rules**: Update when notifications should be sent
2. **Message Content**: Modify notification text/messages
3. **Recipients**: Change who receives notifications
4. **Timing**: Modify when notifications are sent

### Performance Considerations
1. **Bulk Operations**: Use bulk insert for multiple notifications
2. **Indexing**: Ensure proper database indexes
3. **Caching**: Cache notification counts for performance
4. **Cleanup**: Implement notification cleanup policies

### Security Considerations
1. **Authorization**: Ensure only authorized users can send notifications
2. **Rate Limiting**: Prevent notification spam
3. **Input Validation**: Validate notification data
4. **Privacy**: Don't expose sensitive information in notifications

## Error Handling

### Common Issues
- **Token Expiration**: Handle JWT token refresh
- **Network Errors**: Retry failed notification sends
- **Database Errors**: Log and handle gracefully
- **Real-time Connection**: Fallback to polling if WebSocket fails

### Logging
- Log all notification sends for debugging
- Track notification delivery success/failure
- Monitor notification volumes for performance

## Testing Checklist

### Unit Tests
- [ ] Notification model relationships
- [ ] Notification service methods
- [ ] Controller endpoints
- [ ] API route handlers

### Integration Tests
- [ ] End-to-end notification flow
- [ ] Real-time notification delivery
- [ ] Database consistency
- [ ] Frontend state updates

### Manual Testing
- [ ] Auction ending notifications
- [ ] Admin notification panel
- [ ] Real-time updates
- [ ] Notification filtering
- [ ] Mark as read/unread
- [ ] Delete/restore notifications

## Future Enhancements

### Planned Features
- Push notifications for mobile apps
- Email notifications for important events
- Notification preferences per user
- Notification templates system
- Bulk notification management
- Notification analytics

### Technical Debt
- Consolidate notification services
- Improve real-time reliability
- Add notification queuing system
- Implement notification archiving
- Add notification search functionality

## Troubleshooting

### Common Issues
1. **Notifications not appearing**: Check WebSocket connection and user permissions
2. **Duplicate notifications**: Verify deduplication logic in services
3. **Missing translations**: Ensure both `message_ar` and `message_en` are set
4. **Performance issues**: Check database indexes and query optimization

### Debug Commands
```bash
# Check notification counts
php artisan tinker
>>> App\Models\Notification::count()

# Check recent notifications
>>> App\Models\Notification::latest()->take(5)->get()

# Check user's notifications
>>> App\Models\Notification::where('user_id', 123)->count()
```

### Logs to Check
- Laravel logs: `storage/logs/laravel.log`
- Frontend console logs
- WebSocket server logs
- Database query logs

## Contact Information
For questions about the notification system, contact the development team or refer to this documentation.

**Last Updated**: November 13, 2025
**Version**: 2.1</content>
<parameter name="filePath">/home/dev-motorssooq-dashboard/docs/Notification_System_Documentation.md