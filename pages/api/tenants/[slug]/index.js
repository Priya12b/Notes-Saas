// pages/api/tenants/[slug]/index.js
import { connect } from '../../../../lib/db';
import Tenant from '../../../../models/Tenant';
import { requireAuth } from '../../../../lib/auth';

async function handler(req, res) {
  await connect();
  const { slug } = req.query;

  if (req.method === 'GET') {
    const tenant = await Tenant.findOne({ slug });
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });
    return res.json({ plan: tenant.plan, slug: tenant.slug, name: tenant.name });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

export default requireAuth(handler);
