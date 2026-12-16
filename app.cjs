// cPanel / Phusion Passenger (Dianahost) CommonJS startup entry file
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
require('tsx/cjs');
require('./server.ts');
