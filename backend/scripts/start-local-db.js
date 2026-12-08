const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const dataDir = path.join(__dirname, '..', '.mongodb-data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

async function startLocalMongo() {
  const mongod = await MongoMemoryServer.create({
    instance: {
      port: 27017,
      dbName: 'student_info_system',
      dbPath: dataDir,
      storageEngine: 'wiredTiger',
    },
  });

  console.log(`Persistent local MongoDB running at: ${mongod.getUri()}`);
  console.log(`Data directory: ${dataDir}`);
  console.log('Press Ctrl+C to stop.');

  const shutdown = async () => {
    console.log('\nStopping local MongoDB...');
    await mongod.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startLocalMongo().catch((err) => {
  console.error('Failed to start local MongoDB:', err);
  process.exit(1);
});
