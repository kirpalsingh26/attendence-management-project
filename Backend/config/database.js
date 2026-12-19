const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  // If already connected, return
  if (isConnected && mongoose.connection.readyState === 1) {
    return;
  }

  const primaryUri = process.env.MONGODB_URI;
  const localFallbackUri = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/attendance-management';

  const tryConnect = async (uri, isFallback = false) => {
    mongoose.set('strictQuery', false);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
    });
    isConnected = true;
    console.log(`✅ MongoDB Connected (${isFallback ? 'Fallback Local' : 'Primary'}): ${conn.connection.host}`);
    return conn;
  };

  try {
    if (primaryUri) {
      await tryConnect(primaryUri, false);
      return;
    }
  } catch (error) {
    console.error(`❌ Primary MongoDB Connection Error: ${error.message}`);
    // If primary was not local, try fallback to local MongoDB
    if (primaryUri && !primaryUri.includes('127.0.0.1') && !primaryUri.includes('localhost')) {
      console.log('🔄 Attempting fallback connection to local MongoDB...');
      try {
        await tryConnect(localFallbackUri, true);
        return;
      } catch (fallbackError) {
        console.error(`❌ Local fallback connection also failed: ${fallbackError.message}`);
      }
    }
    console.error('⚠️  Server will continue running but database features will not work.');
    console.error('💡 Fix: Ensure local MongoDB is running (brew services start mongodb-community) or add your IP to MongoDB Atlas whitelist.');
    isConnected = false;
  }
};

module.exports = connectDB;
