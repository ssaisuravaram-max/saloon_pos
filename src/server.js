const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const mongoose = require('mongoose');
const env = require('./config/env');
const connectDB = require('../config/db');
const app = require('./app');

function ensureClientBuild() {
  const projectRoot = path.resolve(__dirname, '..');
  const indexFile = path.join(projectRoot, 'Client', 'dist', 'index.html');

  if (!fs.existsSync(indexFile)) {
    console.log('Client build not found; building production client...');
    execFileSync('npm', ['run', 'build', '--workspace=saloon-pos-client'], {
      cwd: projectRoot,
      stdio: 'inherit',
    });
  }
}

async function start() {
  ensureClientBuild();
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
