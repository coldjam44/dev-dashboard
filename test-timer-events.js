import Pusher from 'pusher-js';

// Test timer event delivery from broadcaster
const pusher = new Pusher('3022905328fef38c0222', {
  cluster: 'ap2',
  forceTLS: true
});

console.log('Testing timer event delivery...');

pusher.connection.bind('connected', () => {
  console.log('✅ Pusher connected successfully');

  // Subscribe to auction.71 (broadcaster is sending to these)
  const channel = pusher.subscribe('auction.71');

  channel.bind('timer.update', (data) => {
    console.log('⏰ Received timer.update event:', JSON.stringify(data, null, 2));
  });

  console.log('📺 Listening for timer.update events on auction.71 channel...');
});

pusher.connection.bind('error', (err) => {
  console.error('❌ Pusher connection error:', err);
});

// Listen for 20 seconds
setTimeout(() => {
  console.log('⏹️  Test completed');
  pusher.disconnect();
  process.exit(0);
}, 20000);
