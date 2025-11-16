import RealtimeProviderClient from "@/components/RealtimeProviderClient";

// Provide a default metadataBase so Next can resolve social images in production.
// Uses the NEXT_PUBLIC_METADATA_BASE env var if set, otherwise falls back to localhost with the PORT.
export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_METADATA_BASE || `http://localhost:${process.env.PORT || 49160}`),
};

// Client-side script to fix WebSocket HMR URL
const WebSocketFix = () => {
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    // Override the WebSocket URL for HMR to use localhost instead of the current origin
    const originalWebSocket = window.WebSocket;
    window.WebSocket = function(url, protocols) {
      // If this is a webpack-hmr WebSocket connection, redirect to localhost
      if (url && url.includes('/_next/webpack-hmr')) {
        url = url.replace(/^wss?:\/\/[^\/]+/, 'ws://localhost:3000');
        console.log('🔧 [WebSocket Fix] Redirecting HMR WebSocket to:', url);
      }
      return new originalWebSocket(url, protocols);
    };
    window.WebSocket.prototype = originalWebSocket.prototype;
  }
  return null;
};

export default function RootLayout({ children }) {
  // Root layout must include html and body tags (Next.js App Router requirement).
  // Locale-specific layout lives under src/app/[locale]/layout.jsx and will render
  // inside the <body> provided here.
  return (
    <html lang="en">
      <body>
        <WebSocketFix />
        <RealtimeProviderClient>{children}</RealtimeProviderClient>
      </body>
    </html>
  );
}
