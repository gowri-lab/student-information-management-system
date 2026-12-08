const mongoose = require('mongoose');

/**
 * Establishes a MongoDB connection using the configured URI.
 */
async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(mongoUri);
  return conn;
}

module.exports = { connectDB };
