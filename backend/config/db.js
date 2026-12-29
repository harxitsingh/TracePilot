import mongoose from 'mongoose';

/**
 * Connects  to MongoDB using Mongoose and the MONGO_URI environment variable.
 *
 * Security note:
 * Never print the MONGO_URI string directly because it contains database credentials.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error(
      'MONGO_URI is missing. Copy backend/.env.example to backend/.env and add your MongoDB Atlas URI.'
    );
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      dbName: 'tracepilot',
    });
    // Log only the host and database name, never the full URI or credentials
    console.log(
      `MongoDB connected successfully (host: ${conn.connection.host}, db: ${conn.connection.name})`
    );
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    throw error;
  }
}
