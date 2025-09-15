
import { connect } from '../../../../lib/db';
import Tenant from '../../../../models/Tenant';
import { requireRole } from '../../../../lib/auth';
import { runCors } from '../../../../utils/cors';

async function handler(req, res) {
  await runCors(req, res);
  await connect();

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { slug } = req.query;

  // Find tenant doc in DB
  const tenantDoc = await Tenant.findOne({ slug });
  if (!tenantDoc) return res.status(404).json({ error: 'Tenant not found' });

  // If already pro, return current status (idempotent)
  if (tenantDoc.plan === 'pro') {
    return res.status(200).json({ success: true, plan: tenantDoc.plan });
  }

  // Perform upgrade
  tenantDoc.plan = 'pro';    // standard canonical value: 'free' | 'pro'
  await tenantDoc.save();

  return res.status(200).json({ success: true, plan: tenantDoc.plan });
}

// Wrap with requireRole('Admin') — this ensures the request is authenticated
// and the user has role === 'Admin'. We also enforce admin must belong to same tenant.
export default function wrapped(req, res) {
  return requireRole('Admin', async (req2, res2) => {
    // requireRole already attached req2.ctx with user + tenant
    if (!req2.ctx || !req2.ctx.user) return res2.status(401).json({ error: 'Unauthorized' });
    // Only allow admin of the same tenant to upgrade that tenant
    if (req2.ctx.user.tenant !== req2.query.slug) {
      return res2.status(403).json({ error: 'Cannot upgrade other tenant' });
    }
    try {
      return handler(req2, res2);
    } catch (err) {
      console.error('Upgrade error', err);
      return res2.status(500).json({ error: 'Server error' });
    }
  })(req, res);
}
