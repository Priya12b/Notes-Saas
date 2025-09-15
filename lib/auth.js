// /lib/auth.js
import jwt from 'jsonwebtoken';
import { connect } from './db';
import User from '../models/User';
import Tenant from '../models/Tenant';

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

export async function verifyToken(req, res) {
  const auth = req.headers.authorization || req.headers.Authorization;
  if (!auth) return null;
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    await connect();
    const user = await User.findOne({ email: payload.email });
    if (!user) return null;
    const tenant = await Tenant.findOne({ slug: user.tenant });
    return { user, tenant };
  } catch (err) {
    return null;
  }
}

export function requireAuth(handler) {
  return async (req, res) => {
    const ctx = await verifyToken(req, res);
    if (!ctx) return res.status(401).json({ error: 'Unauthorized' });
    req.ctx = ctx;
    return handler(req, res);
  };
}

export function requireRole(role, handler) {
  return requireAuth(async (req, res) => {
    if (!req.ctx.user) return res.status(401).json({ error: 'Unauthorized' });
    if (req.ctx.user.role !== role) return res.status(403).json({ error: 'Forbidden' });
    return handler(req, res);
  });
}
