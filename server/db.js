import mongoose from "mongoose";

const DEFAULT_URI = "mongodb://127.0.0.1:27017/smart_canteen";

let lastConnectionError = null;

export async function connectToMongoDB() {
  const uri = process.env.MONGODB_URI || DEFAULT_URI;
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    lastConnectionError = null;
    console.log(`MongoDB connected (${mongoose.connection.name})`);
  } catch (error) {
    lastConnectionError = error instanceof Error ? error.message : String(error);
    console.error("MongoDB connection failed:", lastConnectionError);
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function getDbStatus() {
  return {
    connected: isDbConnected(),
    readyState: mongoose.connection.readyState,
    error: lastConnectionError,
  };
}
