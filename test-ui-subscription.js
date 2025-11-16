#!/usr/bin/env node
import Pusher from 'pusher-js';

// Test live UI subscription to auction.71 (same as broadcaster sends)
const pusher = new Pusher('3022905328fef38c0222', {
  cluster: 'ap2',
  forceTLS: true
});

console.log('🔌 Testing live auction UI subscription...');

pusher.connection.bind('connected', () => {
  console.log('✅ Pusher connected');
  
  const channel = pusher.subscribe('auction.71');
  
  channel.bind('pusher:subscription_succeeded', () => {
    console.log('✅ Subscribed to auction.71 channel');
  });
  
  channel.bind('timer.update', (data) => {
    console.log('⏰ timer.update event received:', data);
  });
  
  channel.bind('new.bid', (data) => {
    console.log('💰 new.bid event received:', data);
  });
  
  console.log('📺 Listening for events on auction.71...');
});

pusher.connection.bind('error', (err) => {
  console.error('❌ Connection error:', err);
});

// Run for 20 seconds
setTimeout(() => {
  console.log('⏹️  Test complete');
  pusher.disconnect();
  process.exit(0);
}, 20000);
