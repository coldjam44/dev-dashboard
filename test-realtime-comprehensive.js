#!/usr/bin/env node
import Pusher from 'pusher-js';

console.log('🧪 Comprehensive realtime test - simulating UI behavior\n');

const pusher = new Pusher('3022905328fef38c0222', {
  cluster: 'ap2',
  forceTLS: true
});

let timerEvents = 0;
let bidEvents = 0;

pusher.connection.bind('connected', () => {
  console.log('✅ Pusher connected');
  
  const channel71 = pusher.subscribe('auction.71');
  
  channel71.bind('pusher:subscription_succeeded', () => {
    console.log('✅ Subscribed to auction.71');
  });
  
  channel71.bind('timer.update', (data) => {
    timerEvents++;
    if (timerEvents <= 3) {
      console.log(`⏰ [${timerEvents}] Timer: ${data.remaining_seconds}s remaining`);
    }
  });
  
  const channel1 = pusher.subscribe('auction.1');
  
  channel1.bind('pusher:subscription_succeeded', () => {
    console.log('✅ Subscribed to auction.1 (bid test)');
  });
  
  channel1.bind('new.bid', (data) => {
    bidEvents++;
    console.log(`💰 [${bidEvents}] New bid: ${data.price || data.bid_amount}`);
  });
  
  console.log('\n📺 Listening for 15 seconds...\n');
});

setTimeout(() => {
  console.log('\n📊 Results:');
  console.log(`  Timer events: ${timerEvents}`);
  console.log(`  Bid events: ${bidEvents}`);
  console.log(timerEvents > 10 ? '\n✅ Timers working!' : '\n⚠️  Timer issue');
  pusher.disconnect();
  process.exit(0);
}, 15000);
