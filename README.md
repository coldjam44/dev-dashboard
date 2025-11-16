# MotorsSooq Dashboard

A Next.js-based dashboard application for managing MotorsSooq auctions, built with React 19 and modern web technologies.

## Features

- **Auction Management**: Create, monitor, and manage vehicle auctions
- **Real-time Updates**: Live bidding and auction status updates using Pusher
- **Automatic Auction Ending**: Timer-based automatic auction closure
- **Bid Management**: Place and track bids with real-time feedback
- **Winner Display**: Automatic winner determination and display
- **Complete Auction Listings**: Full auction information display including starting prices, locations, and status
- **Multi-language Support**: Arabic and English localization
- **Responsive Design**: Mobile-friendly interface

## Tech Stack

- **Frontend**: Next.js 15.3.1, React 19
- **Styling**: CSS Modules, Tailwind CSS
- **Real-time**: Pusher for live updates
- **API**: RESTful API with Laravel backend proxy
- **Process Management**: PM2 for production deployment
- **Development**: ESLint, Hot reloading

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- PM2 (for production)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd dev-motorssooq-dashboard
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

4. Start the development server:
```bash
npm run dev
```

The application will be available at [http://localhost:49160](http://localhost:49160).

### Production Deployment

1. Build the application:
```bash
npm run build
```

2. Start with PM2:
```bash
npm run pm2:start
```

## Project Structure

```
src/
├── app/                 # Next.js app directory
├── components/          # Reusable React components
│   ├── AuctionDetailsPage.jsx
│   ├── BiddingBox.jsx
│   └── AuctionWinnerCard.jsx
├── services/            # Business logic services
│   ├── auctionEndingService.js
│   ├── auctionApi.js
│   └── realtimeService.js
├── hooks/               # Custom React hooks
├── context/             # React context providers
├── store/               # State management
├── utils/               # Utility functions
├── styles/              # CSS styles
└── i18n/                # Internationalization
```

## Key Components

### Auction System

- **AuctionDetailsPage**: Main auction display with bidding interface
- **BiddingBox**: Bid placement component with countdown timer
- **AuctionWinnerCard**: Winner display component
- **AuctionEndingService**: Handles automatic and manual auction ending

### API Integration

- **Auction API**: `/api/auctions/[id]` - Auction operations
- **Auto-close API**: `/api/auctions/[id]/auto-close` - No-auth automatic ending
- **Manual close API**: `/api/auctions/[id]/close` - Authenticated manual ending

## Auction Ending System

The auction ending system automatically closes auctions when timers expire:

1. **Timer Monitoring**: Active auctions are monitored for expiration
2. **Database Update**: Automatic closure updates database status
3. **UI Update**: Frontend reflects ended status immediately
4. **Winner Determination**: Highest bidder is declared winner

See [docs/AUCTION_ENDING_SYSTEM.md](docs/AUCTION_ENDING_SYSTEM.md) for detailed documentation.

## Recent Fixes

### Auction Listing Display Issues
Fixed display problems where auction cards showed "$NaN" for starting prices, empty location fields, "unknown" status, "Unknown Seller" names, and missing images. See [docs/AUCTION_LISTING_DISPLAY_FIX.md](docs/AUCTION_LISTING_DISPLAY_FIX.md) for complete details.

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run pm2:start` - Start with PM2
- `npm run pm2:stop` - Stop PM2 process

### Testing

Run the test suite:
```bash
npm test
```

### Code Quality

- ESLint configuration: `eslint.config.mjs`
- Pre-commit hooks ensure code quality

## Environment Variables

```env
NEXT_PUBLIC_API_URL=http://backend.motorssooq.com/api
NEXT_PUBLIC_PUSHER_APP_KEY=your_pusher_key
NEXT_PUBLIC_PUSHER_CLUSTER=your_cluster
PORT=49160
```

## Contributing

1. Follow the existing code style
2. Add tests for new features
3. Update documentation as needed
4. Ensure all tests pass before submitting

## License

This project is proprietary software for MotorsSooq.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
