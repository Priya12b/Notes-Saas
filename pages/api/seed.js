// /pages/api/seed.js
// This is a node script style file so we can run `node ./pages/api/seed.js` locally
import 'dotenv/config'; 
import bcrypt from 'bcryptjs';
import { connect } from '../../lib/db.js';
import Tenant from '../../models/Tenant.js';
import User from '../../models/User.js';

async function seed() {
  await connect();
  const tenants = [
    { slug: 'acme', name: 'Acme' },
    { slug: 'globex', name: 'Globex' }
  ];
  for (const t of tenants) {
    await Tenant.updateOne({ slug: t.slug }, t, { upsert: true });
  }
  const password = 'password';
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);
  const users = [
    { email: 'admin@acme.test', passwordHash: hash, role: 'Admin', tenant: 'acme', name: 'Acme Admin' },
    { email: 'user@acme.test', passwordHash: hash, role: 'Member', tenant: 'acme', name: 'Acme User' },
    { email: 'admin@globex.test', passwordHash: hash, role: 'Admin', tenant: 'globex', name: 'Globex Admin' },
    { email: 'user@globex.test', passwordHash: hash, role: 'Member', tenant: 'globex', name: 'Globex User' }
  ];
  for (const u of users) {
    await User.updateOne({ email: u.email }, u, { upsert: true });
  }
  console.log('Seed done');
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
