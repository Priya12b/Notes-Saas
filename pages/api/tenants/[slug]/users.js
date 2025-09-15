// pages/api/tenants/[slug]/users.js

import { connect } from '../../../../lib/db';
import User from '../../../../models/User';
import { requireAuth } from '../../../../lib/auth';
import { runCors } from '../../../../utils/cors';
import bcrypt from 'bcryptjs';

async function handler(req, res) {
  await runCors(req, res);
  await connect();

  const { tenant, user } = req.ctx;
  const { slug } = req.query;

  // Only Admin of this tenant can invite
  if (user.role !== 'Admin' || tenant.slug !== slug) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  if (req.method === 'POST') {
    const { email, password, role } = req.body;

    // Validation
    if (!email || !password || !role)
      return res.status(400).json({ error: 'Email, password, and role required' });

    if (!['Admin', 'Member'].includes(role))
      return res.status(400).json({ error: 'Role must be Admin or Member' });

    try {
      const existing = await User.findOne({ email, tenant: slug });
      if (existing) return res.status(400).json({ error: 'User already exists' });

      const hashed = await bcrypt.hash(password, 10);

      const newUser = await User.create({
        email,
        passwordHash: hashed,
        role,
        tenant: slug,
      });

      return res.json({
        _id: newUser._id,
        email: newUser.email,
        role: newUser.role,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Error creating user' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

export default requireAuth(handler);
