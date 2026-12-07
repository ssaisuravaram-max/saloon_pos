const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const env = require('./config/env');
const connectDB = require('../config/db');
const app = require('./app');

function verifyClientBuild() {
  const indexFile = path.resolve(__dirname, '../Client/dist/index.html');
  if (!fs.existsSync(indexFile)) {
    throw new Error('Client build is missing. Run "npm run build" during deployment before starting the server.');
  }
}

async function start() {
  verifyClientBuild();
  await connectDB();
  const server = app.listen(env.port, () => {
    console.log(`API listening on http://localhost:${env.port}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  process.exit(1);
});

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
