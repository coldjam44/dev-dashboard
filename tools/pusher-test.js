import Pusher from 'pusher-js';

const key = process.env.NEXT_PUBLIC_PUSHER_KEY || '3022905328fef38c0222';
const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'ap2';

console.log('Pusher test using key', key, 'cluster', cluster);

const opts = {
  cluster,
  forceTLS: true,
  encrypted: true,
  disableStats: true,
};

// enable debug logging
if (typeof Pusher !== 'undefined') {
  Pusher.logToConsole = true;
}

const pusher = new Pusher(key, opts);

pusher.connection.bind('connected', () => console.log('Pusher connected'));
pusher.connection.bind('error', (e) => console.error('Pusher error', e));

const channelName = process.argv[2] || 'auction.48';
console.log('Subscribing to', channelName);
const ch = pusher.subscribe(channelName);
ch.bind('new.bid', (data) => {
  console.log('Received new.bid:', JSON.stringify(data, null, 2));
  process.exit(0);
});

// keep alive
setTimeout(() => {
  console.log('Timeout: no events received');
  process.exit(2);
}, 20000);
