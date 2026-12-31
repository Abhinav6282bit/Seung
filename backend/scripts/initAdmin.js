import dotenv from 'dotenv';
dotenv.config();
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User, BeltLevel, AcademySettings } from '../models/index.js';
import { DEFAULT_BELT_LEVELS, ROLES } from '../utils/constants.js';

async function initAdmin() {
  const email = process.env.ADMIN_EMAIL, password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before running init-admin.');
  await connectDatabase();
  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) console.log(`Admin user already exists: ${existing.email}`);
  else {
    await User.create({ name: process.env.ADMIN_NAME || 'Academy Administrator', email: email.toLowerCase().trim(), phone: process.env.ADMIN_PHONE || '', passwordHash: await User.hashPassword(password), role: ROLES.ADMIN, accountStatus: 'active' });
    console.log(`Created initial admin account: ${email}`);
  }
  let beltCount = 0;
  for (const level of DEFAULT_BELT_LEVELS) {
    if (!(await BeltLevel.findOne({ $or: [{ name: level.name }, { order: level.order }] }))) { await BeltLevel.create(level); beltCount += 1; }
  }
  console.log(`Belt levels verified (added ${beltCount}).`);
  await AcademySettings.findOneAndUpdate({ singletonKey: 'default' }, { $setOnInsert: { singletonKey: 'default' } }, { upsert: true, new: true });
  console.log('Academy settings document verified.');
  await disconnectDatabase();
}
initAdmin().catch((err) => { console.error('init-admin failed:', err.message); process.exit(1); });
