# Notification System Documentation

## Overview
The MotorsSooq notification system is a comprehensive bilingual (Arabic/English) notification platform that handles real-time notifications for auction events, ad moderation, and user registrations. The system is built with a Laravel backend and Next.js frontend, supporting both manual and automatic notification triggers.

## Architecture

### Backend Components
- **AuctionController.php**: Primary controller handling auction operations and notification sending
- **Notification Model**: Database model for storing notification records
- **Database Schema**: `notifications` table with bilingual message fields (`message_ar`, `message_en`)

### Frontend Components
- **Notifications.jsx**: Main notifications page component
- **NotCard.jsx**: Individual notification card component with action buttons
- **NotificationsContext**: React context for managing notification state

## Notification Types

### Auction Notifications
Triggered when auctions end (manually or automatically):
- **Winner Notification**: Sent to the highest bidder
- **Bidder Notifications**: Sent to all other bidders who participated
- **Admin Notification**: Sent to system administrators

### Ad Moderation Notifications
- **New Ad Submission**: Sent to admins for review
- **Ad Status Updates**: Approval/rejection notifications to sellers

### User Registration Notifications
- **New User Registration**: Sent to admins when new users join

## Bilingual Implementation

### Database Structure
```sql
CREATE TABLE notifications (
    id INT PRIMARY KEY,
    type VARCHAR(255),
    message_ar TEXT,  -- Arabic message content
    message_en TEXT,  -- English message content
    ad_id INT NULL,
    from_user_id INT NULL,
    to_user_id INT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
```

### Backend Message Creation
The `sendAuctionEndNotifications()` method in `AuctionController.php` creates bilingual notifications:

```php
// Arabic winner message
$message_ar = "تهانينا! لقد فزت في المزاد للسيارة: {$auction->car->title}";

// English winner message
$message_en = "Congratulations! You won the auction for: {$auction->car->title}";

// Create notification with both languages
Notification::create([
    'type' => 'auction_ended',
    'message_ar' => $message_ar,
    'message_en' => $message_en,
    'ad_id' => $auction->id,
    'to_user_id' => $winner->id,
    'from_user_id' => $auction->user_id,
]);
```

### Frontend Message Display
Components use dynamic locale-based message selection:

```javascript
// In Notifications.jsx
message={notification["message_" + locale]}

// In NotCard.jsx - UI text localization
{locale === "en" ? "Approve" : "قبول"}
{locale === "en" ? "Reject" : "رفض"}
{locale === "en" ? "Delete" : "حذف"}
```

## Key Implementation Details

### Notification Creation Flow
1. **Trigger Event**: Auction ends (manual/auto), ad submitted, user registers
2. **Backend Processing**: `AuctionController` or relevant controller creates notification
3. **Database Storage**: Bilingual messages stored in `notifications` table
4. **Real-time Delivery**: WebSocket/Pusher integration for instant delivery
5. **Frontend Display**: Notifications page shows messages based on user locale

### Arabic Text Standards
- **Consistent Terminology**: Use standard Arabic automotive/motors terms
- **Proper Grammar**: Maintain correct Arabic grammar and sentence structure
- **Cultural Adaptation**: Consider Arabic-speaking user preferences and expectations
- **RTL Support**: Ensure proper right-to-left text rendering in UI components

### Action Button Localization
The `NotCard` component includes fully localized action buttons and modal dialogs:

```javascript
// Approve/Reject/Delete buttons
{locale === "en" ? "Approve" : "قبول"}
{locale === "en" ? "Reject" : "رفض"}
{locale === "en" ? "Delete" : "حذف"}

// Modal dialogs with Arabic text
{locale === "en" ? "Reject Ad" : "رفض الإعلان"}
{locale === "en" ? "Would you like to send a rejection reason?" : "هل تريد إرسال سبب الرفض للمستخدم؟"}
```

## API Endpoints

### Notification Management
- `GET /api/notifications`: Fetch user notifications
- `POST /api/notifications/{id}/read`: Mark notification as read
- `DELETE /api/notifications/{id}`: Delete notification

### Auction Management
- `PATCH /api/auctions/{id}/extend`: Extend auction by specified minutes
- `PATCH /api/auctions/{id}/set-time`: Set auction to end in exactly X minutes from now
- `PATCH /api/auctions/{id}/close`: Manually close auction and determine winner

## Admin Auction Controls

### AuctionActions Component
The `AuctionActions.jsx` component provides admin controls for managing active auctions:

#### Extend Auction
- **Purpose**: Add additional time to an ongoing auction
- **Functionality**: Allows admins to extend auction duration by 1-60 minutes
- **UI**: Number input with +/- buttons and "Extend X min" button
- **API**: `PATCH /api/auctions/{id}/extend`

#### Set to 1 Minute
- **Purpose**: Instantly set auction to end in exactly 1 minute
- **Functionality**: Overrides current end time to be exactly 60 seconds from now
- **Use Case**: Useful for testing auction endings or urgent closures
- **UI**: Orange "Set to 1 min" button with confirmation dialog
- **API**: `PATCH /api/auctions/{id}/set-time`

#### End Auction
- **Purpose**: Manually close auction and determine winner
- **Functionality**: Immediately ends auction, processes winner, sends notifications
- **UI**: Red "End Auction" button with confirmation dialog
- **API**: `PATCH /api/auctions/{id}/close`

### Real-time Updates
All auction time changes trigger real-time WebSocket broadcasts to update all connected clients' countdown timers instantly.

## Best Practices

### Adding New Notification Types
1. **Define Message Templates**: Create both Arabic and English message templates
2. **Update Database Schema**: Ensure new fields support bilingual content
3. **Frontend Integration**: Add locale-based message display logic
4. **Testing**: Test both language variants thoroughly

### Arabic Localization Guidelines
1. **Use Native Speakers**: Have Arabic content reviewed by native speakers
2. **Consistent Translation**: Maintain consistent terminology across all notifications
3. **Context Awareness**: Ensure translations consider the automotive domain context
4. **Pluralization**: Handle Arabic pluralization rules correctly

### Performance Considerations
1. **Database Indexing**: Index notification queries by user_id and is_read status
2. **Pagination**: Implement pagination for large notification lists
3. **Cleanup**: Regularly archive old notifications to maintain performance

## Troubleshooting

### Common Issues
1. **Missing Arabic Text**: Check database `message_ar` field population
2. **Locale Detection**: Verify `useLocale()` hook returns correct locale
3. **Real-time Delivery**: Check Pusher/WebSocket connection status
4. **Notification Filtering**: Ensure proper filtering logic in Notifications.jsx

### Debug Steps
1. Check browser console for locale detection issues
2. Verify database notification records have both `message_ar` and `message_en`
3. Test WebSocket connection and event binding
4. Check notification context state management

## Future Enhancements

### Planned Features
- Push notification support for mobile apps
- Email notification templates with Arabic RTL support
- Notification categories and filtering options
- Bulk notification management for admins
- Notification analytics and engagement tracking

### Scalability Improvements
- Notification queue system for high-volume scenarios
- Database partitioning for large notification tables
- Caching layer for frequently accessed notifications
- CDN integration for notification images

## Maintenance Notes

### Regular Tasks
- Monitor notification delivery success rates
- Review and update Arabic translations annually
- Clean up old notification records
- Update dependencies and security patches

### Code Ownership
- **Backend**: AuctionController.php maintained by backend team
- **Frontend**: Notification components maintained by frontend team
- **Database**: Notification schema changes require DBA approval
- **Real-time**: WebSocket/Pusher configuration maintained by DevOps

---

*This documentation was created to ensure future Copilots can effectively maintain and enhance the MotorsSooq notification system while preserving the comprehensive Arabic language support.*</content>
<parameter name="filePath">/home/dev-motorssooq-dashboard/docs/NOTIFICATION_SYSTEM.md