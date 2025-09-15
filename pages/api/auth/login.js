
// pages/api/auth/login.js
import { connect } from '../../../lib/db.js';
import User from '../../../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { runCors } from '../../../utils/cors.js';
import { loginSchema } from '../../../utils/validation.js';
import * as R from '../../../utils/response.js';

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';
const TOKEN_EXP = '7d';

export default async function handler(req, res) {
  await runCors(req, res);
  if (req.method !== 'POST') return R.badRequest(res, 'Only POST allowed');

  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error && parsed.error.errors ? parsed.error.errors : [];
      const details = errors.map((e) => ({ path: e.path, message: e.message }));
      console.log("Validation details:", details);
      return R.badRequest(res, 'Validation failed', details);
    }

    await connect();
    const { email, password } = parsed.data;
    const user = await User.findOne({ email });
    if (!user) return R.unauthorized(res, 'Invalid credentials');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return R.unauthorized(res, 'Invalid credentials');

    const token = jwt.sign({ email: user.email, tenant: user.tenant, role: user.role }, JWT_SECRET, { expiresIn: TOKEN_EXP });
    return R.ok(res, { token, email: user.email, role: user.role, tenant: user.tenant });
  } catch (err) {
    console.error('Login error', err);
    console.error('Full error object:', err); // Log the full error object
    return R.serverError(res, 'Login failed');
  }
}
