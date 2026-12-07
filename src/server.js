const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const mongoose = require('mongoose');
const env = require('./config/env');
const connectDB = require('../config/db');
const app = require('./app');

function ensureClientBuild() {
  const projectRoot = path.resolve(__dirname, '..');
  const indexFile = path.join(projectRoot, 'Client', 'dist', 'index.html');

  if (!fs.existsSync(indexFile)) {
    console.log('Client build not found; building production client...');
    const result = spawnSync('npm run build --workspace=saloon-pos-client', {
      cwd: projectRoot,
      shell: true,
      encoding: 'utf8',
    });

    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (result.error) {
      throw new Error(`Could not run the client build: ${result.error.message}`);
    }
    if (result.status !== 0) {
      throw new Error(`Client build failed with exit code ${result.status}.`);
    }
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
