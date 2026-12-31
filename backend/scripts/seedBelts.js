import dotenv from 'dotenv';
dotenv.config();
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { BeltLevel } from '../models/index.js';
import { DEFAULT_BELT_LEVELS } from '../utils/constants.js';

async function seedBelts() {
  await connectDatabase();
  let n = 0;
  for (const level of DEFAULT_BELT_LEVELS) {
    if (!(await BeltLevel.findOne({ $or: [{ name: level.name }, { order: level.order }] }))) { await BeltLevel.create(level); n += 1; }
  }
  console.log(`Inserted ${n} belt level(s).`);
  await disconnectDatabase();
}
seedBelts().catch((err) => { console.error(err.message); process.exit(1); });
