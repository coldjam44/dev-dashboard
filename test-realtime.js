import Pusher from 'pusher-js';
import fs from 'fs';
import path from 'path';

// Load centralized Pusher config
function loadPusherConfig() {
  try {
    const configPath = '/home/pusher-config.env';
    const configContent = fs.readFileSync(configPath, 'utf8');
    const config = {};
    configContent.split('\n').forEach(line => {
      line = line.trim();
      if (line && !line.startsWith('#') && line.includes('=')) {
        const [key, value] = line.split('=', 2);
        config[key.trim()] = value.trim();
      }
    });
    return config;
  } catch (error) {
    console.log('Could not load centralized config, using hardcoded values');
    return {
      PUSHER_APP_KEY: '1d658e961371d1b063c4',
      PUSHER_APP_CLUSTER: 'us2'
    };
  }
}

const config = loadPusherConfig();

// Test real-time connectivity - updated with new key
const pusher = new Pusher(config.PUSHER_APP_KEY, {
  cluster: config.PUSHER_APP_CLUSTER,
  forceTLS: true
});

console.log('Testing Pusher connection...');

pusher.connection.bind('connected', () => {
  console.log('✅ Pusher connected successfully');

  // Subscribe to auction channel (use auction.1 to match the test event)
  const channel = pusher.subscribe('auction.1');

  channel.bind('new.bid', (data) => {
    console.log('📡 Received new.bid event:', JSON.stringify(data, null, 2));
  });

  console.log('📺 Listening for new.bid events on auction.1 channel...');
  console.log('💡 Run pusher_test.php to trigger test events');
});

pusher.connection.bind('error', (err) => {
  console.error('❌ Pusher connection error:', err);
});

// Keep the script running for 15 seconds to listen for events
setTimeout(() => {
  console.log('⏹️  Test completed - disconnecting...');
  pusher.disconnect();
  process.exit(0);
}, 15000);