import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase() {
  if (!env.MONGODB_URI) throw new Error('MONGODB_URI is not configured in environment variables.');
  mongoose.set('strictQuery', true);
  let conn;
  try {
    conn = await mongoose.connect(env.MONGODB_URI, { autoIndex: !env.IS_PROD });
  } catch (err) {
    if (String(err?.syscall || '').includes('querySrv') || String(err?.message || '').includes('querySrv')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      conn = await mongoose.connect(env.MONGODB_URI, { autoIndex: !env.IS_PROD });
    } else {
      throw err;
    }
  }
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
