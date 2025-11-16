const io = require('socket.io-client');

// Edit SOCKET_URL via env or leave default
const SOCKET_URL = process.env.SOCKET_URL || 'https://backend.motorssooq.com:6001';
const ORIGIN = process.env.ORIGIN || 'http://192.168.100.226:3001';

console.log('SOCKET_URL:', SOCKET_URL);
console.log('ORIGIN:', ORIGIN);

const socket = io(SOCKET_URL, {
  transports: ['websocket'],
  withCredentials: true,
  transportOptions: {
    websocket: {
      extraHeaders: {
        Origin: ORIGIN
      },
      rejectUnauthorized: false
    }
  }
});

socket.on('connect', () => {
  console.log('socket connected', socket.id);
});

socket.on('disconnect', (reason) => {
  console.log('socket disconnected', reason);
});

socket.on('connect_error', (err) => {
  console.error('connect_error', err && err.message ? err.message : err);
});

socket.on('new.bid', (data) => {
  console.log('EVENT new.bid ->', JSON.stringify(data));
});

// Also listen to Laravel style channel:event names
socket.on('auction.38:NewBidEvent', (data) => {
  console.log('EVENT auction.38:NewBidEvent ->', JSON.stringify(data));
});

// Keep process alive
setInterval(() => {}, 1000);
